import type { ConnectedAccount, NormalizedActivity } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { config } from "../config.js";
import { ProviderService } from "./provider-service.js";
import { ActivityService } from "./activity-service.js";

type StravaTokenResponse = {
  token_type: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: {
    id: number;
    username?: string;
    firstname?: string;
    lastname?: string;
  };
};

type StravaWebhookEvent = {
  aspect_type: "create" | "update" | "delete";
  event_time: number;
  object_id: number;
  object_type: "activity" | "athlete";
  owner_id: number;
  subscription_id: number;
  updates?: Record<string, string>;
};

type StoredStravaAccount = {
  id: string;
  userId: string;
  provider: string;
  providerAthleteId: string | null;
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string | null;
  expiresAt: Date | null;
};

function requireStravaConfig(): void {
  if (!config.strava.clientId || !config.strava.clientSecret || !config.strava.redirectUri) {
    throw new Error("Missing Strava OAuth configuration. Set STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, and STRAVA_REDIRECT_URI.");
  }
}

function toConnectedAccount(account: {
  id: string;
  userId: string;
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string | null;
  expiresAt: Date | null;
}): ConnectedAccount {
  return {
    id: account.id,
    userId: account.userId,
    provider: "strava",
    accessToken: account.accessTokenEncrypted,
    refreshToken: account.refreshTokenEncrypted ?? undefined,
    expiresAt: account.expiresAt?.toISOString()
  };
}

export class StravaService {
  constructor(
    private readonly providerService = new ProviderService(),
    private readonly activityService = new ActivityService()
  ) {}

  buildAuthorizationUrl(userId: string, mobileRedirectUri?: string): string {
    requireStravaConfig();

    const state = Buffer.from(
      JSON.stringify({
        userId,
        mobileRedirectUri
      }),
      "utf8"
    ).toString("base64url");

    const query = new URLSearchParams({
      client_id: config.strava.clientId,
      redirect_uri: config.strava.redirectUri,
      response_type: "code",
      approval_prompt: "auto",
      scope: config.strava.scopes.join(","),
      state
    });

    return `https://www.strava.com/oauth/mobile/authorize?${query.toString()}`;
  }

  async exchangeCodeForAccount(code: string, userId: string): Promise<ConnectedAccount> {
    requireStravaConfig();

    const response = await fetch("https://www.strava.com/api/v3/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: config.strava.clientId,
        client_secret: config.strava.clientSecret,
        code,
        grant_type: "authorization_code"
      }).toString()
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Strava token exchange failed: ${response.status} ${errorText}`);
    }

    const tokens = (await response.json()) as StravaTokenResponse;
    const athleteId = tokens.athlete?.id;

    if (!athleteId) {
      throw new Error("Strava authorization_code exchange did not return an athlete id.");
    }

    await prisma.connectedAccount.upsert({
      where: {
        id: `${userId}_strava`
      },
      update: {
        providerAthleteId: String(athleteId),
        accessTokenEncrypted: tokens.access_token,
        refreshTokenEncrypted: tokens.refresh_token,
        expiresAt: new Date(tokens.expires_at * 1000),
        syncStatus: "connected"
      },
      create: {
        id: `${userId}_strava`,
        userId,
        provider: "strava",
        providerAthleteId: String(athleteId),
        accessTokenEncrypted: tokens.access_token,
        refreshTokenEncrypted: tokens.refresh_token,
        expiresAt: new Date(tokens.expires_at * 1000),
        syncStatus: "connected"
      }
    });

    return {
      id: `${userId}_strava`,
      userId,
      provider: "strava",
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(tokens.expires_at * 1000).toISOString()
    };
  }

  private async refreshAccessTokenIfNeeded(account: StoredStravaAccount) {
    const expiresAtMs = account.expiresAt?.getTime();
    const shouldRefresh = Boolean(
      account.refreshTokenEncrypted &&
        expiresAtMs &&
        expiresAtMs - Date.now() <= 60 * 60 * 1000
    );

    if (!shouldRefresh) {
      return account;
    }

    const response = await fetch("https://www.strava.com/api/v3/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: config.strava.clientId,
        client_secret: config.strava.clientSecret,
        grant_type: "refresh_token",
        refresh_token: account.refreshTokenEncrypted ?? ""
      }).toString()
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Strava token refresh failed: ${response.status} ${errorText}`);
    }

    const tokens = (await response.json()) as StravaTokenResponse;
    const refreshedAthleteId = tokens.athlete?.id ? String(tokens.athlete.id) : account.providerAthleteId;

    return prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        providerAthleteId: refreshedAthleteId,
        accessTokenEncrypted: tokens.access_token,
        refreshTokenEncrypted: tokens.refresh_token,
        expiresAt: new Date(tokens.expires_at * 1000),
        syncStatus: "connected"
      }
    });
  }

  private async syncConnectedAccount(account: StoredStravaAccount): Promise<{ imported: number; activities: NormalizedActivity[] }> {
    const resolvedAccount = await this.refreshAccessTokenIfNeeded(account);

    const normalizedActivities = await this.providerService.syncActivities(
      toConnectedAccount(resolvedAccount)
    );

    const imported = await this.activityService.upsertActivities(normalizedActivities);

    await prisma.connectedAccount.update({
      where: {
        id: resolvedAccount.id
      },
      data: {
        syncStatus: "synced",
        lastSyncedAt: new Date()
      }
    });

    return {
      imported,
      activities: normalizedActivities
    };
  }

  async syncUserActivities(userId: string): Promise<{ imported: number; activities: NormalizedActivity[] }> {
    const account = await prisma.connectedAccount.findFirst({
      where: {
        userId,
        provider: "strava"
      }
    });

    if (!account) {
      throw new Error("User does not have a connected Strava account.");
    }

    return this.syncConnectedAccount(account);
  }

  verifyWebhook(mode: string, verifyToken: string, challenge: string): { "hub.challenge": string } {
    if (!config.strava.webhookVerifyToken) {
      throw new Error("Missing STRAVA_WEBHOOK_VERIFY_TOKEN configuration.");
    }

    if (mode !== "subscribe" || verifyToken !== config.strava.webhookVerifyToken) {
      throw new Error("Invalid Strava webhook verification request.");
    }

    return {
      "hub.challenge": challenge
    };
  }

  async handleWebhookEvent(event: StravaWebhookEvent): Promise<{ processed: boolean; reason?: string }> {
    if (event.object_type !== "activity") {
      return {
        processed: false,
        reason: "Ignored non-activity webhook event."
      };
    }

    const account = await prisma.connectedAccount.findFirst({
      where: {
        provider: "strava",
        providerAthleteId: String(event.owner_id)
      }
    });

    if (!account) {
      return {
        processed: false,
        reason: "No connected Strava account found for webhook owner."
      };
    }

    if (event.aspect_type === "delete") {
      await prisma.activity.deleteMany({
        where: {
          provider: "strava",
          providerActivityId: String(event.object_id),
          userId: account.userId
        }
      });

      return {
        processed: true
      };
    }

    await this.syncConnectedAccount(account);

    return {
      processed: true
    };
  }
}
