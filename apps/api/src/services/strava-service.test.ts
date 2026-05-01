import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../db/client.js";
import { config } from "../config.js";
import { StravaService } from "./strava-service.js";

test("syncUserActivities refreshes expiring tokens and preserves athlete id when refresh response omits athlete", async () => {
  const providerService = {
    syncActivities: async () => [
      {
        provider: "strava",
        providerActivityId: "activity-1",
        userId: "user-1",
        title: "Morning Run",
        sportType: "run",
        distanceMeters: 5000,
        movingTimeSeconds: 1200,
        elapsedTimeSeconds: 1250,
        elevationGainMeters: 20,
        startedAt: "2026-04-12T07:00:00.000Z"
      }
    ]
  };
  const activityService = {
    upsertActivities: async () => 1
  };
  const service = new StravaService(providerService as never, activityService as never);
  const originalFindFirst = prisma.connectedAccount.findFirst;
  const originalUpdate = prisma.connectedAccount.update;
  const originalClientId = config.strava.clientId;
  const originalClientSecret = config.strava.clientSecret;
  const originalRedirectUri = config.strava.redirectUri;
  const originalFetch = globalThis.fetch;
  const updateCalls: any[] = [];

  config.strava.clientId = "client-id";
  config.strava.clientSecret = "client-secret";
  config.strava.redirectUri = "http://localhost:4000/auth/strava/callback";

  (prisma.connectedAccount as any).findFirst = async () => ({
    id: "user-1_strava",
    userId: "user-1",
    provider: "strava",
    providerAthleteId: "12345",
    accessTokenEncrypted: "old-token",
    refreshTokenEncrypted: "refresh-token",
    expiresAt: new Date(Date.now() + 10 * 60 * 1000)
  });
  (prisma.connectedAccount as any).update = async (args: any) => {
    updateCalls.push(args);
    return {
      id: "user-1_strava",
      userId: "user-1",
      provider: "strava",
      providerAthleteId: args.data.providerAthleteId ?? "12345",
      accessTokenEncrypted: args.data.accessTokenEncrypted ?? "old-token",
      refreshTokenEncrypted: args.data.refreshTokenEncrypted ?? "refresh-token",
      expiresAt: args.data.expiresAt ?? new Date(Date.now() + 2 * 60 * 60 * 1000),
      syncStatus: args.data.syncStatus ?? "connected"
    };
  };

  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        token_type: "Bearer",
        access_token: "fresh-token",
        refresh_token: "fresh-refresh-token",
        expires_at: Math.floor(Date.now() / 1000) + 7200
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      }
    )) as typeof fetch;

  try {
    const result = await service.syncUserActivities("user-1");
    assert.equal(result.imported, 1);
    assert.equal(updateCalls.length, 2);
    assert.equal(updateCalls[0]?.data?.providerAthleteId, "12345");
    assert.equal(updateCalls[0]?.data?.accessTokenEncrypted, "fresh-token");
    assert.equal(updateCalls[1]?.data?.syncStatus, "synced");
  } finally {
    (prisma.connectedAccount as any).findFirst = originalFindFirst;
    (prisma.connectedAccount as any).update = originalUpdate;
    config.strava.clientId = originalClientId;
    config.strava.clientSecret = originalClientSecret;
    config.strava.redirectUri = originalRedirectUri;
    globalThis.fetch = originalFetch;
  }
});

test("handleWebhookEvent deletes matching activities for delete events", async () => {
  const service = new StravaService({} as never, {} as never);
  const originalFindFirst = prisma.connectedAccount.findFirst;
  const originalDeleteMany = prisma.activity.deleteMany;
  const deleteCalls: Array<Record<string, unknown>> = [];

  (prisma.connectedAccount as any).findFirst = async () => ({
    id: "user-1_strava",
    userId: "user-1",
    provider: "strava",
    providerAthleteId: "12345",
    accessTokenEncrypted: "token",
    refreshTokenEncrypted: "refresh",
    expiresAt: new Date(Date.now() + 7200_000)
  });
  (prisma.activity as any).deleteMany = async (args: any) => {
    deleteCalls.push(args);
    return { count: 1 };
  };

  try {
    const result = await service.handleWebhookEvent({
      aspect_type: "delete",
      event_time: 1,
      object_id: 9876,
      object_type: "activity",
      owner_id: 12345,
      subscription_id: 1
    });

    assert.deepEqual(result, { processed: true });
    assert.equal(deleteCalls.length, 1);
    assert.deepEqual(deleteCalls[0], {
      where: {
        provider: "strava",
        providerActivityId: "9876",
        userId: "user-1"
      }
    });
  } finally {
    (prisma.connectedAccount as any).findFirst = originalFindFirst;
    (prisma.activity as any).deleteMany = originalDeleteMany;
  }
});
