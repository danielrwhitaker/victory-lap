export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type ActivityVisibility = "private" | "followers" | "public";
export type ProviderName = "strava" | "garmin" | "coros";
export type UserProfile = {
    id: string;
    displayName: string;
    homeCity: string;
    weeklyMileageTarget: number;
    preferredPaceMinPerMile: [number, number];
    experienceLevel: ExperienceLevel;
    preferredDistancesKm: number[];
};
export type ConnectedAccount = {
    id: string;
    userId: string;
    provider: ProviderName;
    accessToken: string;
    refreshToken?: string;
    expiresAt?: string;
};
export type NormalizedActivity = {
    provider: ProviderName;
    providerActivityId: string;
    userId: string;
    title: string;
    startedAt: string;
    distanceMeters: number;
    movingTimeSeconds: number;
    elapsedTimeSeconds: number;
    elevationGainMeters: number;
    averageHeartRate?: number;
    averagePaceSecondsPerKm: number;
    sportType: "run" | "trail_run" | "walk";
    visibility: ActivityVisibility;
    sourcePayload: Record<string, unknown>;
};
export type Club = {
    id: string;
    name: string;
    description: string;
    city: string;
    latitude: number;
    longitude: number;
    skillBand: ExperienceLevel;
    typicalPaceMinPerMile: [number, number];
    weeklyMileageBand: [number, number];
    visibility: "public" | "private";
};
export type Event = {
    id: string;
    clubId: string;
    title: string;
    scheduledAt: string;
    distanceKm: number;
    surface: "road" | "trail" | "track";
    capacity: number;
};
export type ClubDiscoveryQuery = {
    city?: string;
    skillBand?: ExperienceLevel;
    weeklyMileage?: number;
};
export type ProviderConnectionStatus = {
    provider: ProviderName;
    available: boolean;
    status: "available" | "partner_approval_required" | "planned";
    notes?: string;
};
