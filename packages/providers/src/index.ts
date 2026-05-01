import type { NormalizedActivity, ProviderName } from "@victorylap/domain";

export type ProviderAuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

export type RawProviderActivity = Record<string, unknown>;

export type ProviderAdapter = {
  name: ProviderName;
  availability: "available" | "partner_approval_required" | "planned";
  notes?: string;
  fetchActivities(tokens: ProviderAuthTokens): Promise<RawProviderActivity[]>;
  normalizeActivity(activity: RawProviderActivity, userId: string): NormalizedActivity;
};

class InMemoryProviderRegistry {
  constructor(private readonly adapters: ProviderAdapter[]) {}

  get(name: ProviderName): ProviderAdapter {
    const adapter = this.adapters.find((item) => item.name === name);

    if (!adapter) {
      throw new Error(`Unknown provider: ${name}`);
    }

    return adapter;
  }

  list(): ProviderAdapter[] {
    return this.adapters;
  }
}

const stravaAdapter: ProviderAdapter = {
  name: "strava",
  availability: "available",
  notes: "Public OAuth/API available. Use webhooks for incremental sync.",
  async fetchActivities(tokens): Promise<RawProviderActivity[]> {
    const response = await fetch("https://www.strava.com/api/v3/athlete/activities?per_page=30&page=1", {
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Strava activities request failed: ${response.status} ${errorText}`);
    }

    return (await response.json()) as RawProviderActivity[];
  },
  normalizeActivity(activity, userId): NormalizedActivity {
    const distanceMeters = Number(activity.distance ?? 0);
    const movingTimeSeconds = Number(activity.moving_time ?? 0);
    const sportType =
      activity.sport_type === "TrailRun"
        ? "trail_run"
        : activity.type === "Walk"
          ? "walk"
          : "run";
    const visibility =
      activity.visibility === "everyone" ? "public" : activity.visibility === "only_me" ? "private" : "followers";

    return {
      id: String(activity.id),
      provider: "strava",
      providerActivityId: String(activity.id),
      userId,
      title: String(activity.name ?? "Run"),
      startedAt: String(activity.start_date),
      distanceMeters,
      movingTimeSeconds,
      elapsedTimeSeconds: Number(activity.elapsed_time ?? movingTimeSeconds),
      elevationGainMeters: Number(activity.total_elevation_gain ?? 0),
      averageHeartRate: activity.average_heartrate ? Number(activity.average_heartrate) : undefined,
      averagePaceSecondsPerKm: distanceMeters > 0 ? Math.round(movingTimeSeconds / (distanceMeters / 1000)) : 0,
      sportType,
      visibility,
      sourcePayload: activity
    };
  }
};

const garminAdapter: ProviderAdapter = {
  name: "garmin",
  availability: "partner_approval_required",
  notes: "Requires Garmin Connect Developer Program approval for production access.",
  async fetchActivities(): Promise<RawProviderActivity[]> {
    return [];
  },
  normalizeActivity(): NormalizedActivity {
    throw new Error("Garmin normalization is not enabled until provider access is approved.");
  }
};

const corosAdapter: ProviderAdapter = {
  name: "coros",
  availability: "partner_approval_required",
  notes: "Treat as gated integration pending COROS approval and exact API terms.",
  async fetchActivities(): Promise<RawProviderActivity[]> {
    return [];
  },
  normalizeActivity(): NormalizedActivity {
    throw new Error("COROS normalization is not enabled until provider access is approved.");
  }
};

export const providerRegistry = new InMemoryProviderRegistry([
  stravaAdapter,
  garminAdapter,
  corosAdapter
]);

export type ProviderAdapterRegistry = InMemoryProviderRegistry;
