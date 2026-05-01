import "./env.js";

export type ProviderName = "strava" | "garmin" | "coros";

export type AppConfig = {
  apiName: string;
  environment: "development" | "test" | "production";
  athleteSyncApiKey: string;
  adminReviewApiKey: string;
  providerAvailability: Record<ProviderName, boolean>;
  strava: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    scopes: string[];
    webhookVerifyToken: string;
  };
  supabase: {
    url: string;
    publishableKey: string;
    serviceRoleKey: string;
    assignmentUploadsBucket: string;
    signedDownloadExpiresInSeconds: number;
    unreferencedUploadCleanupMinAgeHours: number;
  };
  app: {
    mobileRedirectUri: string;
  };
};

export const config: AppConfig = {
  apiName: "victory-lap-api",
  environment: (process.env.NODE_ENV as AppConfig["environment"] | undefined) ?? "development",
  athleteSyncApiKey: process.env.ATHLETE_SYNC_API_KEY ?? "",
  adminReviewApiKey: process.env.ADMIN_REVIEW_API_KEY ?? "",
  providerAvailability: {
    strava: true,
    garmin: false,
    coros: false
  },
  strava: {
    clientId: process.env.STRAVA_CLIENT_ID ?? "",
    clientSecret: process.env.STRAVA_CLIENT_SECRET ?? "",
    redirectUri: process.env.STRAVA_REDIRECT_URI ?? "http://localhost:4000/auth/strava/callback",
    scopes: (process.env.STRAVA_SCOPES ?? "read,activity:read_all").split(",").map((scope) => scope.trim()),
    webhookVerifyToken: process.env.STRAVA_WEBHOOK_VERIFY_TOKEN ?? ""
  },
  supabase: {
    url: process.env.SUPABASE_URL ?? "",
    publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    assignmentUploadsBucket: process.env.SUPABASE_ASSIGNMENT_UPLOADS_BUCKET ?? "assignment-uploads",
    signedDownloadExpiresInSeconds: Number(process.env.SUPABASE_SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS ?? "900"),
    unreferencedUploadCleanupMinAgeHours: Number(
      process.env.SUPABASE_UNREFERENCED_UPLOAD_CLEANUP_MIN_AGE_HOURS ?? "24"
    )
  },
  app: {
    mobileRedirectUri: process.env.APP_MOBILE_REDIRECT_URI ?? "victorylap://strava/callback"
  }
};
