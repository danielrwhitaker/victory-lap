import "./env.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { WebSocketServer } from "ws";
import { z } from "zod";
import { config } from "./config.js";
import { ensureDatabaseConnection } from "./db/bootstrap.js";
import { prisma } from "./db/client.js";
import { ClubService } from "./services/club-service.js";
import { ProviderService } from "./services/provider-service.js";
import { ActivityService } from "./services/activity-service.js";
import { StravaService } from "./services/strava-service.js";
import { AccountService } from "./services/account-service.js";
import { UserService } from "./services/user-service.js";
import { AuthService } from "./services/auth-service.js";
import { ClubMembershipService } from "./services/club-membership-service.js";
import { EventRsvpService } from "./services/event-rsvp-service.js";
import { AthleteHubService } from "./services/athlete-hub-service.js";
import { NotificationService } from "./services/notification-service.js";
import { NilService } from "./services/nil-service.js";
import { ModerationService } from "./services/moderation-service.js";
import { AdminAuditService } from "./services/admin-audit-service.js";
import { ProgramMemberReconciliationService } from "./services/program-member-reconciliation-service.js";
import { CoachWorkspaceService } from "./services/coach-workspace-service.js";
import { RateLimitService } from "./services/rate-limit-service.js";
import { realtimeService } from "./services/realtime-service.js";
import { HttpError, unauthorizedError } from "./lib/http-error.js";
import { handleStravaCallbackQuery, renderStravaCompletionPage } from "./lib/strava-callback.js";

const clubService = new ClubService();
const providerService = new ProviderService();
const activityService = new ActivityService();
const stravaService = new StravaService(providerService, activityService);
const accountService = new AccountService();
const userService = new UserService();
const authService = new AuthService();
const clubMembershipService = new ClubMembershipService();
const eventRsvpService = new EventRsvpService();
const notificationService = new NotificationService();
const athleteHubService = new AthleteHubService(notificationService);
const nilService = new NilService(notificationService);
const moderationService = new ModerationService(notificationService);
const adminAuditService = new AdminAuditService();
const programMemberReconciliationService = new ProgramMemberReconciliationService();
const coachWorkspaceService = new CoachWorkspaceService();
const rateLimitService = new RateLimitService();

const clubQuerySchema = z.object({
  search: z.string().optional(),
  city: z.string().optional(),
  skillBand: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  weeklyMileage: z.coerce.number().optional(),
  sort: z.enum(["recommended", "name"]).optional()
});
const updateProfileBodySchema = z.object({
  displayName: z.string().min(1),
  homeCity: z.string().min(1),
  shareOnlineStatus: z.boolean().optional(),
  weeklyMileageTarget: z.number().int().positive().optional()
});
const createClubBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  city: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  skillBand: z.enum(["beginner", "intermediate", "advanced"]),
  paceMin: z.number().positive(),
  paceMax: z.number().positive(),
  weeklyMileageMin: z.number().int().nonnegative(),
  weeklyMileageMax: z.number().int().positive(),
  visibility: z.enum(["public", "private"])
});
const updateClubBodySchema = createClubBodySchema;
const createEventBodySchema = z.object({
  title: z.string().min(1),
  scheduledAt: z.string().min(1),
  distanceKm: z.number().positive(),
  surface: z.enum(["road", "trail", "track"]),
  capacity: z.number().int().positive()
});
const eventAttendanceStatusBodySchema = z.object({
  status: z.enum(["confirmed", "absent", "excused"]).nullable()
});
const createCoachGroupBodySchema = z.object({
  name: z.string().trim().min(1),
  parentGroupId: z.string().trim().min(1).optional()
});
const toggleCoachGroupMemberBodySchema = z.object({
  memberUserId: z.string().min(1)
});
const updateCoachMemberNotesBodySchema = z.object({
  coachNotes: z.string().trim().max(2000)
});
const createCoachInviteBodySchema = z.object({
  athleteName: z.string().trim().min(1),
  contact: z.string().trim().min(1),
  groupIds: z.array(z.string().min(1)).default([])
});
const createCoachAssignmentBodySchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  dueAt: z.string().min(1),
  type: z.enum(["easy_run", "tempo", "track_session", "long_run", "strength", "race_prep", "recovery"]),
  kind: z.enum(["training", "upload"]),
  externalUrl: z.string().trim().min(1).optional(),
  selectedAll: z.boolean(),
  selectedGroupIds: z.array(z.string().min(1)).default([]),
  selectedMemberIds: z.array(z.string().min(1)).default([])
});
const reviewCoachAssignmentSubmissionBodySchema = z.object({
  athleteId: z.string().min(1),
  coachReviewNote: z.string().trim().max(1000).optional()
});
const transferOwnershipBodySchema = z.object({
  nextOwnerId: z.string().min(1)
});
const vitalsBodySchema = z.object({
  restingHeartRate: z.number().int().positive().optional(),
  maxHeartRate: z.number().int().positive().optional(),
  sleepHours: z.number().positive().max(24).optional(),
  hydrationLiters: z.number().positive().max(10).optional(),
  sorenessLevel: z.number().int().min(1).max(10),
  stressLevel: z.enum(["low", "moderate", "high"]),
  injuryStatus: z.enum(["healthy", "monitoring", "rehab"])
});
const ingestVitalsBodySchema = vitalsBodySchema.extend({
  userId: z.string().min(1),
  capturedAt: z.string().optional()
});
const assignmentSubmissionBodySchema = z.object({
  notes: z.string().trim().min(1).optional(),
  activityIds: z.array(z.string().min(1)).optional(),
  uploads: z.array(
    z.object({
      fileName: z.string().min(1),
      kind: z.enum(["video", "image", "document", "gps", "spreadsheet"]),
      mimeType: z.string().optional(),
      sizeBytes: z.number().int().positive().max(250_000_000).optional(),
      storageBucket: z.string().min(1).optional(),
      storageObjectPath: z.string().min(1).optional(),
      fileUrl: z.string().min(1).optional()
    })
    .refine(
      (upload) => Boolean(upload.fileUrl || (upload.storageBucket && upload.storageObjectPath)),
      "Each upload must include a fileUrl or a storage bucket/path reference."
    )
  ).optional()
});
const assignmentUploadPrepareBodySchema = z.object({
  fileName: z.string().trim().min(1),
  kind: z.enum(["video", "image", "document", "gps", "spreadsheet"]),
  mimeType: z.string().trim().min(1).optional(),
  sizeBytes: z.number().int().positive().max(250_000_000).optional()
});
const socialPostBodySchema = z.object({
  clubId: z.string().min(1).optional(),
  content: z.string().min(1),
  highlightedResult: z.string().optional(),
  tags: z.array(z.string().min(1)).optional(),
  visibility: z.enum(["team", "public", "coaches"]).default("team")
});
const coachVerificationRequestBodySchema = z.object({
  organizationName: z.string().min(1),
  level: z.enum(["college", "pro"]),
  title: z.string().min(1),
  notes: z.string().optional()
});
const nilPartnerVerificationRequestBodySchema = z.object({
  organizationName: z.string().min(1),
  title: z.string().min(1),
  website: z.string().min(1).optional(),
  notes: z.string().optional()
});
const recruitingProgramBodySchema = z.object({
  schoolName: z.string().min(1),
  level: z.enum(["college", "pro"]),
  division: z.enum(["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"]),
  city: z.string().min(1),
  state: z.string().min(1),
  conference: z.string().min(1),
  website: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  coachContactName: z.string().min(1).optional(),
  coachContactEmail: z.string().email().optional(),
  admissionsContactEmail: z.string().email().optional(),
  admissionsContactUrl: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  crossCountryFocus: z.string().min(1),
  cultureNote: z.string().min(1),
  rosterSize: z.number().int().positive(),
  standards: z.array(
    z.object({
      eventName: z.string().min(1),
      mark: z.string().min(1),
      category: z.enum(["target", "development", "walk_on"])
    })
  ).min(1)
});
const recruitingProgramReviewBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1),
  anonymous: z.boolean().optional()
});
const recruitingProgramsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  level: z.enum(["college", "pro"]).optional(),
  source: z.enum(["verified_program", "official_results", "identity_enriched", "directory_only"]).optional(),
  savedOnly: z.coerce.boolean().optional(),
  sort: z.enum(["recommended", "alphabetical"]).optional(),
  limit: z.coerce.number().int().positive().max(100).optional()
});
const programMemberProfileBodySchema = z.object({
  favoriteMovie: z.string().trim().max(120).optional(),
  favoriteAthlete: z.string().trim().max(120).optional(),
  personalNote: z.string().trim().max(280).optional()
});
const personalBestBodySchema = z.object({
  eventName: z.string().min(1),
  mark: z.string().min(1),
  season: z.string().min(1).optional(),
  sourceNote: z.string().min(1).optional()
});
const personalBestVerificationBodySchema = z.object({
  status: z.enum(["verified", "rejected"]),
  sourceNote: z.string().min(1).optional()
});
const chatMessageBodySchema = z.object({
  body: z.string().trim().min(1).optional(),
  attachments: z.array(
    z.object({
      fileName: z.string().min(1),
      kind: z.enum(["video", "image", "document", "gps", "spreadsheet"]),
      mimeType: z.string().optional(),
      sizeBytes: z.number().int().positive().max(250_000_000).optional(),
      storageBucket: z.string().min(1).optional(),
      storageObjectPath: z.string().min(1).optional(),
      fileUrl: z.string().min(1).optional()
    })
  ).optional()
}).refine((value) => Boolean(value.body?.trim() || value.attachments?.length), {
  message: "Message must include text or at least one attachment."
});
const createChatConversationBodySchema = z.object({
  title: z.string().trim().min(1).optional(),
  type: z.enum(["team", "recruiting"]),
  clubId: z.string().min(1).optional(),
  participantUserIds: z.array(z.string().min(1)).min(1)
});
const pushDeviceBodySchema = z.object({
  expoPushToken: z.string().min(1),
  platform: z.string().min(1),
  appMode: z.string().min(1)
});
const adminCoachVerificationReviewBodySchema = z.object({
  status: z.enum(["verified", "rejected"]),
  notes: z.string().optional()
});
const brandDealApplicationBodySchema = z.object({
  pitch: z.string().trim().min(1)
});
const brandDealApplicationReviewBodySchema = z.object({
  status: z.enum(["in_review", "offered", "delivering", "completed", "paid", "declined"]),
  notes: z.string().trim().min(1).optional()
});
const brandDealApplicationDecisionBodySchema = z.object({
  status: z.enum(["accepted", "declined", "withdrawn"])
});
const brandDealProofBodySchema = z.object({
  note: z.string().trim().min(1),
  fileUrl: z.string().trim().min(1).optional(),
  fileName: z.string().trim().min(1).optional(),
  mimeType: z.string().trim().min(1).optional(),
  sizeBytes: z.number().int().positive().max(250_000_000).optional()
});
const contentReportBodySchema = z.object({
  targetType: z.enum(["chat_message", "social_post", "brand_deal_application", "program_review"]),
  targetId: z.string().min(1),
  reason: z.string().min(1),
  details: z.string().optional()
});
const contentReportReviewBodySchema = z.object({
  status: z.enum(["reviewed", "dismissed", "actioned"]),
  reviewedNotes: z.string().optional()
});
const adminUsersQuerySchema = z.object({
  search: z.string().optional()
});
const adminProgramMemberCandidatesQuerySchema = z.object({
  search: z.string().optional()
});
const adminProgramMemberMergeBodySchema = z.object({
  targetMemberId: z.string().min(1),
  sourceMemberId: z.string().min(1)
});
const adminAuditQuerySchema = z.object({
  search: z.string().optional(),
  action: z.enum([
    "admin_role_granted",
    "admin_role_removed",
    "coach_verification_reviewed",
    "nil_partner_verification_reviewed",
    "brand_deal_published",
    "content_report_reviewed"
  ]).optional(),
  targetType: z.enum([
    "user",
    "coach_verification",
    "nil_partner_verification",
    "brand_deal_opportunity",
    "content_report"
  ]).optional(),
  accessMode: z.enum(["account", "key"]).optional(),
  limit: z.coerce.number().int().positive().max(100).optional()
});
const adminUserRoleBodySchema = z.object({
  isAdmin: z.boolean()
});
const brandDealOpportunityBodySchema = z.object({
  brandName: z.string().min(1),
  campaignTitle: z.string().min(1),
  summary: z.string().min(1),
  compensation: z.string().min(1),
  deliverables: z.string().min(1),
  locationType: z.string().min(1),
  sportFocus: z.string().min(1),
  acceptedRoles: z.array(z.string().trim().min(1)).min(1),
  applicationDeadline: z.string().min(1),
  complianceNotes: z.string().trim().min(1).optional(),
  disclosureRequired: z.boolean().optional(),
  termsVersion: z.string().trim().min(1).optional(),
  complianceStatus: z.enum(["pending", "missing_disclosure", "flagged", "approved"]).optional(),
  verifiedOrganization: z.string().optional()
});
const stravaWebhookVerifySchema = z.object({
  "hub.mode": z.string().min(1),
  "hub.verify_token": z.string().min(1),
  "hub.challenge": z.string().min(1)
});
const stravaWebhookEventSchema = z.object({
  aspect_type: z.enum(["create", "update", "delete"]),
  event_time: z.number(),
  object_id: z.number(),
  object_type: z.enum(["activity", "athlete"]),
  owner_id: z.number(),
  subscription_id: z.number(),
  updates: z.record(z.string(), z.string()).optional()
});

async function authenticateRequestUser(authorizationHeader?: string) {
  return authService.authenticateFromAuthorizationHeader(authorizationHeader);
}

function authenticateAthleteSyncRequest(apiKeyHeader?: string | string[]) {
  const apiKey = Array.isArray(apiKeyHeader) ? apiKeyHeader[0] : apiKeyHeader;

  if (!config.athleteSyncApiKey || apiKey !== config.athleteSyncApiKey) {
    throw unauthorizedError("Unauthorized athlete sync request.");
  }
}

async function authenticateAdminReviewRequest(params: {
  authorizationHeader?: string;
  apiKeyHeader?: string | string[];
}): Promise<{
  actorUserId?: string;
  actorLabel: string;
  accessMode: "account" | "key";
}> {
  const apiKey = Array.isArray(params.apiKeyHeader) ? params.apiKeyHeader[0] : params.apiKeyHeader;

  if (config.adminReviewApiKey && apiKey === config.adminReviewApiKey) {
    return {
      actorLabel: "Admin review key",
      accessMode: "key"
    };
  }

  if (params.authorizationHeader) {
    const authUser = await authenticateRequestUser(params.authorizationHeader);
    const user = await prisma.user.findUnique({
      where: {
        id: authUser.id
      },
      select: {
        id: true,
        isAdmin: true,
        displayName: true,
        email: true
      }
    });

    if (user?.isAdmin) {
      return {
        actorUserId: user.id,
        actorLabel: `${user.displayName} (${user.email})`,
        accessMode: "account"
      };
    }
  }

  throw unauthorizedError("Unauthorized admin review request.");
}

function formatAdminAuditDetails(...parts: Array<string | undefined>): string | undefined {
  const normalized = parts.map((part) => part?.trim()).filter((part): part is string => Boolean(part));
  return normalized.length ? normalized.join(" ") : undefined;
}

function applyRateLimit(key: string, options: { windowMs: number; maxRequests: number }): void {
  rateLimitService.assertWithinLimit(key, {
    windowMs: options.windowMs,
    maxRequests: options.maxRequests
  });
}

function isConfiguredSecret(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return !normalized.includes("your-") && !normalized.includes("set-a-");
}

function inferHttpErrorFromMessage(error: Error): HttpError | null {
  const message = error.message.trim();
  const normalized = message.toLowerCase();

  if (
    normalized.includes("missing bearer token") ||
    normalized.includes("invalid auth token") ||
    normalized.includes("unauthorized")
  ) {
    return unauthorizedError(message);
  }

  if (normalized.includes("rate limit exceeded")) {
    const retryAfterMatch = normalized.match(/try again in (\d+) second/);
    return new HttpError(429, message, "rate_limited", {
      headers: retryAfterMatch
        ? {
            "retry-after": retryAfterMatch[1]
          }
        : undefined
    });
  }

  if (
    normalized.includes("not found") ||
    normalized.includes("no connected strava account") ||
    normalized.includes("could not be found")
  ) {
    return new HttpError(404, message, "not_found");
  }

  if (
    normalized.includes("only ") ||
    normalized.includes("requires a verified") ||
    normalized.includes("requires a verified") ||
    normalized.includes("is not a member") ||
    normalized.includes("is not a participant") ||
    normalized.includes("cannot leave the club") ||
    normalized.includes("cannot remove themselves") ||
    normalized.includes("open this nil conversation") ||
    normalized.includes("can edit personal details")
  ) {
    return new HttpError(403, message, "forbidden");
  }

  if (
    normalized.includes("must keep at least one admin") ||
    normalized.includes("must already be a club member") ||
    normalized.includes("already been claimed")
  ) {
    return new HttpError(409, message, "conflict");
  }

  if (
    normalized.includes("invalid") ||
    normalized.includes("must include") ||
    normalized.includes("must use") ||
    normalized.includes("upload ") ||
    normalized.includes("choose at least one") ||
    normalized.includes("missing strava oauth configuration")
  ) {
    return new HttpError(400, message, "bad_request");
  }

  if (
    normalized.includes("not configured") ||
    normalized.includes("unable to prepare the upload target") ||
    normalized.includes("unable to create a signed download url")
  ) {
    return new HttpError(503, message, "service_unavailable");
  }

  return null;
}

async function getSetupReadiness() {
  let databaseReady = true;

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    databaseReady = false;
  }

  return {
    checks: [
      {
        id: "database",
        label: "Database",
        status: databaseReady ? "ready" : "action_required",
        detail: databaseReady ? "Postgres is reachable from the API." : "Postgres is not reachable from the API."
      },
      {
        id: "supabase",
        label: "Supabase Auth",
        status:
          isConfiguredSecret(config.supabase.url) && isConfiguredSecret(config.supabase.publishableKey)
            ? "ready"
            : "action_required",
        detail:
          isConfiguredSecret(config.supabase.url) && isConfiguredSecret(config.supabase.publishableKey)
            ? "Supabase URL and publishable key are configured."
            : "Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the root .env."
      },
      {
        id: "assignment_storage",
        label: "Assignment Upload Storage",
        status:
          isConfiguredSecret(config.supabase.url) &&
          isConfiguredSecret(config.supabase.serviceRoleKey) &&
          isConfiguredSecret(config.supabase.assignmentUploadsBucket)
            ? "ready"
            : "action_required",
        detail:
          isConfiguredSecret(config.supabase.url) &&
          isConfiguredSecret(config.supabase.serviceRoleKey) &&
          isConfiguredSecret(config.supabase.assignmentUploadsBucket)
            ? `Private assignment upload storage is configured on bucket ${config.supabase.assignmentUploadsBucket}.`
            : "Set SUPABASE_SERVICE_ROLE_KEY and SUPABASE_ASSIGNMENT_UPLOADS_BUCKET for signed assignment uploads."
      },
      {
        id: "strava",
        label: "Strava OAuth",
        status:
          isConfiguredSecret(config.strava.clientId) &&
          isConfiguredSecret(config.strava.clientSecret) &&
          isConfiguredSecret(config.strava.redirectUri)
            ? "ready"
            : "action_required",
        detail:
          isConfiguredSecret(config.strava.clientId) &&
          isConfiguredSecret(config.strava.clientSecret) &&
          isConfiguredSecret(config.strava.redirectUri)
            ? "Strava OAuth values are configured."
            : "Set STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, and STRAVA_REDIRECT_URI."
      },
      {
        id: "athlete_sync",
        label: "External Vitals Ingest",
        status: isConfiguredSecret(config.athleteSyncApiKey) ? "ready" : "action_required",
        detail: isConfiguredSecret(config.athleteSyncApiKey)
          ? "ATHLETE_SYNC_API_KEY is configured."
          : "Set ATHLETE_SYNC_API_KEY for external vitals ingestion."
      },
      {
        id: "admin_review",
        label: "Coach Review Admin",
        status: "ready",
        detail: isConfiguredSecret(config.adminReviewApiKey)
          ? "ADMIN_REVIEW_API_KEY is configured. Logged-in admin accounts can also unlock review access."
          : "Logged-in admin accounts can unlock review access. ADMIN_REVIEW_API_KEY remains available for support sessions."
      },
      {
        id: "mobile_redirect",
        label: "Mobile Redirect URI",
        status: isConfiguredSecret(config.app.mobileRedirectUri) ? "ready" : "action_required",
        detail: isConfiguredSecret(config.app.mobileRedirectUri)
          ? `Mobile redirect URI is ${config.app.mobileRedirectUri}.`
          : "Set APP_MOBILE_REDIRECT_URI for custom app redirects."
      }
    ] as const
  };
}

async function buildServer() {
  const app = Fastify({
    logger: true
  });
  const realtimeWss = new WebSocketServer({ noServer: true });

  await app.register(cors, {
    origin: true
  });

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
    return payload;
  });

  app.setErrorHandler((error, _request, reply) => {
    const normalizedError =
      error instanceof HttpError
        ? error
        : error instanceof z.ZodError
          ? new HttpError(400, error.issues[0]?.message ?? "Invalid request.", "invalid_request")
          : error instanceof Error
            ? inferHttpErrorFromMessage(error) ?? new HttpError(500, "Internal server error.", "internal_error")
            : new HttpError(500, "Internal server error.", "internal_error");

    if (normalizedError.statusCode >= 500) {
      app.log.error(error);
    }

    Object.entries(normalizedError.headers ?? {}).forEach(([headerName, headerValue]) => {
      reply.header(headerName, headerValue);
    });

    reply.code(normalizedError.statusCode).send({
      error: normalizedError.code,
      message: normalizedError.message
    });
  });

  app.server.on("upgrade", (request, socket, head) => {
    void (async () => {
      try {
        const requestUrl = new URL(request.url ?? "/", `http://${request.headers.host ?? "127.0.0.1"}`);

        if (requestUrl.pathname === "/realtime") {
          const accessToken = requestUrl.searchParams.get("accessToken");

          if (!accessToken) {
            throw new Error("Missing access token.");
          }

          const authUser = await authenticateRequestUser(`Bearer ${accessToken}`);

          realtimeWss.handleUpgrade(request, socket, head, (websocket) => {
            realtimeService.registerUserSocket(authUser.id, websocket);
          });
          return;
        }

        if (requestUrl.pathname === "/admin/realtime") {
          const adminReviewKey = requestUrl.searchParams.get("adminReviewKey");
          const accessToken = requestUrl.searchParams.get("accessToken");

          await authenticateAdminReviewRequest({
            authorizationHeader: accessToken ? `Bearer ${accessToken}` : undefined,
            apiKeyHeader: adminReviewKey ?? undefined
          });

          realtimeWss.handleUpgrade(request, socket, head, (websocket) => {
            realtimeService.registerAdminSocket(websocket);
          });
          return;
        }

        socket.destroy();
      } catch {
        if (socket.writable) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        }

        socket.destroy();
      }
    })();
  });

  app.get("/health", async () => ({
    status: "ok"
  }));

  app.get("/setup/readiness", async () => {
    return getSetupReadiness();
  });

  app.get("/providers", async () => ({
    providers: providerService.getProviderStatuses()
  }));

  app.get("/me/profile", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const user = await userService.ensureUserProfile({
      id: authUser.id,
      email: authUser.email
    });

    return {
      user
    };
  });

  app.put("/me/profile", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    await userService.ensureUserProfile({
      id: authUser.id,
      email: authUser.email
    });
    const body = updateProfileBodySchema.parse(request.body);
    const user = await userService.updateUserProfile(authUser.id, body);

    if (typeof body.shareOnlineStatus === "boolean") {
      await athleteHubService.broadcastUserConversationPresence(authUser.id);
    }

    return {
      user
    };
  });

  app.get("/me/dashboard", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      dashboard: await athleteHubService.getDashboard(authUser.id)
    };
  });

  app.get("/directory/users", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const query = z.object({
      search: z.string().optional()
    }).parse(request.query);

    return {
      users: await userService.searchUsers(query.search, authUser.id)
    };
  });

  app.post("/me/devices/push-token", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = pushDeviceBodySchema.parse(request.body);

    await notificationService.registerPushDevice(authUser.id, body);

    return {
      registered: true
    };
  });

  app.get("/me/vitals", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      vitals: await athleteHubService.getVitals(authUser.id)
    };
  });

  app.post("/ingest/vitals", async (request) => {
    authenticateAthleteSyncRequest(request.headers["x-athlete-sync-key"]);
    const body = ingestVitalsBodySchema.parse(request.body);

    return {
      vitals: await athleteHubService.upsertVitals(body.userId, body)
    };
  });

  app.get("/me/assignments", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      assignments: await athleteHubService.listAssignmentsForUser(authUser.id)
    };
  });

  app.post("/assignments/:assignmentId/uploads/prepare", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`assignment-upload-prepare:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 20
    });
    const params = z.object({
      assignmentId: z.string().min(1)
    }).parse(request.params);
    const body = assignmentUploadPrepareBodySchema.parse(request.body);

    return {
      upload: await athleteHubService.prepareAssignmentUpload(authUser.id, params.assignmentId, body)
    };
  });

  app.post("/assignments/:assignmentId/submissions", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`assignment-submit:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 12
    });
    const params = z.object({
      assignmentId: z.string().min(1)
    }).parse(request.params);
    const body = assignmentSubmissionBodySchema.parse(request.body);

    return {
      assignment: await athleteHubService.submitAssignment(authUser.id, params.assignmentId, body)
    };
  });

  app.get("/social/posts", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      posts: await athleteHubService.listSocialPostsForUser(authUser.id)
    };
  });

  app.post("/social/posts", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`social-post:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 10
    });
    const body = socialPostBodySchema.parse(request.body);

    return {
      post: await athleteHubService.createSocialPost(authUser.id, body)
    };
  });

  app.delete("/social/posts/:postId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      postId: z.string().min(1)
    }).parse(request.params);

    await athleteHubService.deleteSocialPost(authUser.id, params.postId);

    return {
      success: true
    };
  });

  app.get("/recruiting/programs", async (request) => {
      const authUser = await authenticateRequestUser(request.headers.authorization);
      const query = recruitingProgramsQuerySchema.parse(request.query);
  
      return {
        programs: await athleteHubService.listRecruitingPrograms(authUser.id, query)
      };
    });

  app.post("/recruiting/programs/:programId/bookmark", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      programId: z.string().min(1)
    }).parse(request.params);

    return await athleteHubService.toggleRecruitingBookmark(authUser.id, params.programId);
  });

  app.post("/recruiting/programs/:programId/reviews", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`program-review:${authUser.id}`, {
      windowMs: 10 * 60_000,
      maxRequests: 10
    });
    const params = z.object({
      programId: z.string().min(1)
    }).parse(request.params);
    const body = recruitingProgramReviewBodySchema.parse(request.body);

    return {
      program: await athleteHubService.createProgramReview(authUser.id, params.programId, body)
    };
  });

  app.post("/recruiting/programs/:programId/claim", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      programId: z.string().min(1)
    }).parse(request.params);

    return {
      program: await athleteHubService.claimRecruitingProgram(authUser.id, params.programId)
    };
  });

  app.post("/recruiting/members/:memberProfileId/claim", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      memberProfileId: z.string().min(1)
    }).parse(request.params);

    return {
      program: await athleteHubService.claimProgramMemberProfile(authUser.id, params.memberProfileId)
    };
  });

  app.put("/recruiting/members/:memberProfileId/profile", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      memberProfileId: z.string().min(1)
    }).parse(request.params);
    const body = programMemberProfileBodySchema.parse(request.body);

    return {
      program: await athleteHubService.updateProgramMemberProfile(authUser.id, params.memberProfileId, body)
    };
  });

  app.get("/me/coach-verification", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      verification: await athleteHubService.getCoachVerification(authUser.id)
    };
  });

  app.post("/me/coach-verification/request", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = coachVerificationRequestBodySchema.parse(request.body);

    return {
      verification: await athleteHubService.requestCoachVerification(authUser.id, body)
    };
  });

  app.get("/me/nil-partner-verification", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      verification: await nilService.getPartnerVerification(authUser.id)
    };
  });

  app.post("/me/nil-partner-verification/request", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = nilPartnerVerificationRequestBodySchema.parse(request.body);

    return {
      verification: await nilService.requestPartnerVerification(authUser.id, body)
    };
  });

  app.get("/admin/coach-verifications/pending", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });

    return {
      pendingVerifications: await athleteHubService.listPendingCoachVerifications()
    };
  });

  app.post("/admin/coach-verifications/:userId/review", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-review:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 60
    });
    const params = z.object({
      userId: z.string().min(1)
    }).parse(request.params);
    const body = adminCoachVerificationReviewBodySchema.parse(request.body);
    const verification = await athleteHubService.reviewCoachVerification(params.userId, body);
    const reviewedUser = await userService.getUserById(params.userId);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: "coach_verification_reviewed",
      outcome: body.status,
      targetType: "coach_verification",
      targetId: params.userId,
      targetLabel: reviewedUser ? `${reviewedUser.displayName} | ${verification.organizationName}` : verification.organizationName,
      details: formatAdminAuditDetails(
        `Status: ${body.status}.`,
        body.notes ? `Notes: ${body.notes}` : undefined
      )
    });

    return {
      verification
    };
  });

  app.get("/admin/nil-partner-verifications/pending", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });

    return {
      pendingVerifications: await nilService.listPendingPartnerVerifications()
    };
  });

  app.post("/admin/nil-partner-verifications/:userId/review", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-review:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 60
    });
    const params = z.object({
      userId: z.string().min(1)
    }).parse(request.params);
    const body = adminCoachVerificationReviewBodySchema.parse(request.body);
    const verification = await nilService.reviewPartnerVerification(params.userId, body);
    const reviewedUser = await userService.getUserById(params.userId);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: "nil_partner_verification_reviewed",
      outcome: body.status,
      targetType: "nil_partner_verification",
      targetId: params.userId,
      targetLabel: reviewedUser ? `${reviewedUser.displayName} | ${verification.organizationName}` : verification.organizationName,
      details: formatAdminAuditDetails(
        `Status: ${body.status}.`,
        body.notes ? `Notes: ${body.notes}` : undefined
      )
    });

    return {
      verification
    };
  });

  app.get("/me/personal-bests", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      personalBests: await athleteHubService.listPersonalBestsForUser(authUser.id)
    };
  });

  app.post("/me/personal-bests", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = personalBestBodySchema.parse(request.body);

    return {
      personalBest: await athleteHubService.createPersonalBest(authUser.id, body)
    };
  });

  app.post("/personal-bests/:personalBestId/verify", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      personalBestId: z.string().min(1)
    }).parse(request.params);
    const body = personalBestVerificationBodySchema.parse(request.body);

    return {
      personalBest: await athleteHubService.verifyPersonalBest(authUser.id, params.personalBestId, body)
    };
  });

  app.get("/coach/personal-bests/pending", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      pendingReviews: await athleteHubService.listPendingPersonalBestReviews(authUser.id)
    };
  });

  app.post("/recruiting/programs", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = recruitingProgramBodySchema.parse(request.body);

    return {
      program: await athleteHubService.createRecruitingProgram(authUser.id, body)
    };
  });

  app.put("/recruiting/programs/:programId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      programId: z.string().min(1)
    }).parse(request.params);
    const body = recruitingProgramBodySchema.parse(request.body);

    return {
      program: await athleteHubService.updateRecruitingProgram(authUser.id, params.programId, body)
    };
  });

  app.get("/nil/opportunities", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      opportunities: await nilService.listOpportunitiesForUser(authUser.id)
    };
  });

  app.post("/nil/opportunities/:opportunityId/apply", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      opportunityId: z.string().min(1)
    }).parse(request.params);
    const body = brandDealApplicationBodySchema.parse(request.body);

    return {
      opportunity: await nilService.applyToOpportunity(authUser.id, params.opportunityId, body)
    };
  });

  app.post("/me/nil/applications/:applicationId/decision", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      applicationId: z.string().min(1)
    }).parse(request.params);
    const body = brandDealApplicationDecisionBodySchema.parse(request.body);

    return {
      opportunity: await nilService.respondToApplication(authUser.id, params.applicationId, body)
    };
  });

  app.post("/me/nil/applications/:applicationId/proof", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      applicationId: z.string().min(1)
    }).parse(request.params);
    const body = brandDealProofBodySchema.parse(request.body);

    return {
      opportunity: await nilService.submitApplicationProof(authUser.id, params.applicationId, body)
    };
  });

  app.post("/me/nil/opportunities", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = brandDealOpportunityBodySchema.parse(request.body);

    return {
      opportunity: await nilService.createOpportunityForPartner(authUser.id, body)
    };
  });

  app.get("/me/nil/applications", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      applications: await nilService.listApplicationsForPartner(authUser.id)
    };
  });

  app.post("/me/nil/applications/:applicationId/review", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      applicationId: z.string().min(1)
    }).parse(request.params);
    const body = brandDealApplicationReviewBodySchema.parse(request.body);

    return {
      application: await nilService.reviewApplication(authUser.id, params.applicationId, body)
    };
  });

  app.post("/me/nil/applications/:applicationId/conversation", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      applicationId: z.string().min(1)
    }).parse(request.params);

    return {
      conversation: await athleteHubService.getOrCreateNilApplicationConversation(authUser.id, params.applicationId)
    };
  });

  app.post("/admin/nil/opportunities", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-publish:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 20
    });
    const body = brandDealOpportunityBodySchema.parse(request.body);
    const opportunity = await nilService.createOpportunityByAdmin(body);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: "brand_deal_published",
      outcome: "published",
      targetType: "brand_deal_opportunity",
      targetId: opportunity.id,
      targetLabel: `${opportunity.brandName} | ${opportunity.campaignTitle}`,
      details: formatAdminAuditDetails(
        `Deadline: ${opportunity.applicationDeadline}.`,
        opportunity.verifiedOrganization ? `Organization: ${opportunity.verifiedOrganization}.` : undefined
      )
    });

    return {
      opportunity
    };
  });

  app.post("/reports", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`content-report:${authUser.id}`, {
      windowMs: 15 * 60_000,
      maxRequests: 12
    });
    const body = contentReportBodySchema.parse(request.body);

    return {
      report: await moderationService.createReport(authUser.id, body)
    };
  });

  app.get("/me/reports", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      reports: await moderationService.listReportsForUser(authUser.id)
    };
  });

  app.get("/admin/reports", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });

    return {
      reports: await moderationService.listReports()
    };
  });

  app.post("/admin/reports/:reportId/review", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-review:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 60
    });
    const params = z.object({
      reportId: z.string().min(1)
    }).parse(request.params);
    const body = contentReportReviewBodySchema.parse(request.body);
    const report = await moderationService.reviewReport(params.reportId, body);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: "content_report_reviewed",
      outcome: body.status,
      targetType: "content_report",
      targetId: report.id,
      targetLabel: report.targetSummary,
      details: formatAdminAuditDetails(
        `Status: ${body.status}.`,
        body.reviewedNotes ? `Notes: ${body.reviewedNotes}` : undefined
      )
    });

    return {
      report
    };
  });

  app.get("/admin/audit", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    const query = adminAuditQuerySchema.parse(request.query);

    return {
      entries: await adminAuditService.listEntries(query)
    };
  });

  app.get("/admin/audit/export", async (request, reply) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    const query = adminAuditQuerySchema.parse(request.query);
    const csv = await adminAuditService.exportEntriesCsv(query);

    reply.header("content-type", "text/csv; charset=utf-8");
    reply.header("content-disposition", 'attachment; filename="victory-lap-admin-audit.csv"');

    return csv;
  });

  app.get("/admin/users", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    const query = adminUsersQuerySchema.parse(request.query);

    return {
      users: await userService.listAdminUsers(query.search)
    };
  });

  app.post("/admin/users/:userId/role", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-role:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 25
    });
    const params = z.object({
      userId: z.string().min(1)
    }).parse(request.params);
    const body = adminUserRoleBodySchema.parse(request.body);
    const user = await userService.setAdminStatus(params.userId, body.isAdmin);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: body.isAdmin ? "admin_role_granted" : "admin_role_removed",
      outcome: body.isAdmin ? "granted" : "removed",
      targetType: "user",
      targetId: user.id,
      targetLabel: `${user.displayName} (${user.email})`,
      details: body.isAdmin ? "Admin access granted." : "Admin access removed."
    });

    realtimeService.invalidateUsers([params.userId], ["profile", "admin"]);

    return {
      user
    };
  });

  app.get("/admin/program-members/reconciliation-candidates", async (request) => {
    await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    const query = adminProgramMemberCandidatesQuerySchema.parse(request.query);

    return {
      candidates: await programMemberReconciliationService.listCandidates(query.search)
    };
  });

  app.post("/admin/program-members/merge", async (request) => {
    const adminActor = await authenticateAdminReviewRequest({
      authorizationHeader: request.headers.authorization,
      apiKeyHeader: request.headers["x-admin-review-key"]
    });
    applyRateLimit(`admin-program-merge:${adminActor.actorUserId ?? adminActor.accessMode}`, {
      windowMs: 60_000,
      maxRequests: 30
    });
    const body = adminProgramMemberMergeBodySchema.parse(request.body);

    const [targetMember, sourceMember] = await Promise.all([
      prisma.programMemberProfile.findUnique({
        where: { id: body.targetMemberId },
        include: {
          program: {
            select: {
              schoolName: true
            }
          }
        }
      }),
      prisma.programMemberProfile.findUnique({
        where: { id: body.sourceMemberId },
        include: {
          program: {
            select: {
              schoolName: true
            }
          }
        }
      })
    ]);

    await programMemberReconciliationService.mergeMembers(body.targetMemberId, body.sourceMemberId);

    await adminAuditService.logAction({
      actorUserId: adminActor.actorUserId,
      actorLabel: adminActor.actorLabel,
      accessMode: adminActor.accessMode,
      action: "program_member_reconciled",
      outcome: "merged",
      targetType: "program_member",
      targetId: body.targetMemberId,
      targetLabel: targetMember ? `${targetMember.displayName} | ${targetMember.program.schoolName}` : body.targetMemberId,
      details: formatAdminAuditDetails(
        sourceMember ? `Merged ${sourceMember.displayName} into target member.` : undefined,
        sourceMember?.program.schoolName ? `Program: ${sourceMember.program.schoolName}` : undefined
      )
    });

    return {
      merged: true
    };
  });

  app.get("/me/chat/conversations", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      conversations: await athleteHubService.listChatConversations(authUser.id)
    };
  });

  app.post("/me/chat/conversations", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`chat-conversation-create:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 8
    });
    const body = createChatConversationBodySchema.parse(request.body);

    return {
      conversation: await athleteHubService.createChatConversation(authUser.id, body)
    };
  });

  app.get("/chat/conversations/:conversationId/messages", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      conversationId: z.string().min(1)
    }).parse(request.params);

    return {
      messages: await athleteHubService.listChatMessages(authUser.id, params.conversationId)
    };
  });

  app.post("/chat/conversations/:conversationId/read", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      conversationId: z.string().min(1)
    }).parse(request.params);

    await athleteHubService.markChatConversationRead(authUser.id, params.conversationId);

    return {
      read: true
    };
  });

  app.post("/chat/conversations/:conversationId/attachments/prepare", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`chat-attachment-prepare:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 30
    });
    const params = z.object({
      conversationId: z.string().min(1)
    }).parse(request.params);
    const body = assignmentUploadPrepareBodySchema.parse(request.body);

    return {
      attachment: await athleteHubService.prepareChatAttachment(authUser.id, params.conversationId, body)
    };
  });

  app.post("/chat/conversations/:conversationId/messages", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    applyRateLimit(`chat-message:${authUser.id}`, {
      windowMs: 60_000,
      maxRequests: 45
    });
    const params = z.object({
      conversationId: z.string().min(1)
    }).parse(request.params);
    const body = chatMessageBodySchema.parse(request.body);

    return {
      message: await athleteHubService.sendChatMessage(authUser.id, params.conversationId, body)
    };
  });

  app.get("/me/providers/strava/start", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const query = z.object({
      redirectUri: z.string().min(1).optional()
    }).parse(request.query);

    return {
      authorizationUrl: stravaService.buildAuthorizationUrl(authUser.id, query.redirectUri)
    };
  });

  app.get("/auth/strava/callback", async (request, reply) => {
    const query = z.object({
      code: z.string().min(1).optional(),
      state: z.string().min(1),
      scope: z.string().optional(),
      error: z.string().min(1).optional()
    }).parse(request.query);
    const result = await handleStravaCallbackQuery(query, {
      exchangeCodeForAccount: (code, userId) => stravaService.exchangeCodeForAccount(code, userId),
      syncUserActivities: (userId) => stravaService.syncUserActivities(userId)
    });

    return reply.type("text/html; charset=utf-8").send(renderStravaCompletionPage(result));
  });

  app.get("/webhooks/strava", async (request, reply) => {
    const query = stravaWebhookVerifySchema.parse(request.query);
    const challenge = stravaService.verifyWebhook(
      query["hub.mode"],
      query["hub.verify_token"],
      query["hub.challenge"]
    );

    return reply.send(challenge);
  });

  app.post("/webhooks/strava", async (request, reply) => {
    const payload = stravaWebhookEventSchema.parse(request.body);
    const result = await stravaService.handleWebhookEvent(payload);

    return reply.send(result);
  });

  app.get("/clubs", async (request) => {
    const query = clubQuerySchema.parse(request.query);

    return {
      clubs: await clubService.listClubs(query)
    };
  });

  app.post("/me/clubs", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const body = createClubBodySchema.parse(request.body);

    return {
      club: await clubService.createClub(authUser.id, body)
    };
  });

  app.get("/me/clubs", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      clubs: await clubService.listClubsForUser(authUser.id),
      memberships: await clubMembershipService.listMembershipsForUser(authUser.id)
    };
  });

  app.put("/clubs/:clubId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = updateClubBodySchema.parse(request.body);

    return {
      club: await clubService.updateClub(authUser.id, params.clubId, body)
    };
  });

  app.get("/clubs/:clubId/events", async (request) => {
    const params = z.object({
      clubId: z.string()
    }).parse(request.params);

    return {
      events: await clubService.listEventsForClub(params.clubId)
    };
  });

  app.get("/clubs/:clubId/members", async (request) => {
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);

    return {
      members: await clubMembershipService.listMembersForClub(params.clubId)
    };
  });

  app.get("/clubs/:clubId/coach/workspace", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);

    return {
      workspace: await coachWorkspaceService.getWorkspace(authUser.id, params.clubId)
    };
  });

  app.post("/clubs/:clubId/coach/groups", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = createCoachGroupBodySchema.parse(request.body);

    return {
      group: await coachWorkspaceService.createGroup(authUser.id, params.clubId, body)
    };
  });

  app.post("/clubs/:clubId/coach/groups/:groupId/members", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1),
      groupId: z.string().min(1)
    }).parse(request.params);
    const body = toggleCoachGroupMemberBodySchema.parse(request.body);

    await coachWorkspaceService.toggleMemberGroup(authUser.id, params.clubId, body.memberUserId, params.groupId);
    return {
      updated: true
    };
  });

  app.put("/clubs/:clubId/coach/members/:memberUserId/notes", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1),
      memberUserId: z.string().min(1)
    }).parse(request.params);
    const body = updateCoachMemberNotesBodySchema.parse(request.body);

    return {
      member: await coachWorkspaceService.updateMemberNotes(authUser.id, params.clubId, params.memberUserId, body)
    };
  });

  app.post("/clubs/:clubId/coach/invites", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = createCoachInviteBodySchema.parse(request.body);

    return {
      invite: await coachWorkspaceService.createInvite(authUser.id, params.clubId, body)
    };
  });

  app.post("/clubs/:clubId/coach/assignments", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = createCoachAssignmentBodySchema.parse(request.body);

    return {
      assignment: await coachWorkspaceService.createAssignment(authUser.id, params.clubId, body)
    };
  });

  app.post("/clubs/:clubId/coach/assignments/:assignmentId/review", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1),
      assignmentId: z.string().min(1)
    }).parse(request.params);
    const body = reviewCoachAssignmentSubmissionBodySchema.parse(request.body);

    return {
      assignment: await coachWorkspaceService.reviewAssignmentSubmission(
        authUser.id,
        params.clubId,
        params.assignmentId,
        body.athleteId,
        body.coachReviewNote
      )
    };
  });

  app.post("/clubs/:clubId/join", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);

    await clubService.joinClub(authUser.id, params.clubId);

    return {
      joined: true
    };
  });

  app.delete("/clubs/:clubId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);

    await clubService.deleteClub(authUser.id, params.clubId);

    return {
      deleted: true
    };
  });

  app.delete("/clubs/:clubId/join", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);

    await clubService.leaveClub(authUser.id, params.clubId);

    return {
      joined: false
    };
  });

  app.post("/clubs/:clubId/transfer-ownership", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = transferOwnershipBodySchema.parse(request.body);

    return {
      club: await clubService.transferOwnership(authUser.id, params.clubId, body.nextOwnerId)
    };
  });

  app.delete("/clubs/:clubId/members/:memberUserId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1),
      memberUserId: z.string().min(1)
    }).parse(request.params);

    await clubService.removeMember(authUser.id, params.clubId, params.memberUserId);

    return {
      removed: true
    };
  });

  app.post("/clubs/:clubId/events", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      clubId: z.string().min(1)
    }).parse(request.params);
    const body = createEventBodySchema.parse(request.body);

    return {
      event: await clubService.createEvent(authUser.id, params.clubId, body)
    };
  });

  app.delete("/events/:eventId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      eventId: z.string().min(1)
    }).parse(request.params);

    await clubService.deleteEvent(authUser.id, params.eventId);

    return {
      deleted: true
    };
  });

  app.get("/events/:eventId/attendees", async (request) => {
    const params = z.object({
      eventId: z.string().min(1)
    }).parse(request.params);

    return {
      attendees: await eventRsvpService.listAttendeesForEvent(params.eventId)
    };
  });

  app.get("/events/:eventId/attendance", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      eventId: z.string().min(1)
    }).parse(request.params);

    return {
      attendance: await eventRsvpService.listAttendanceForEvent(authUser.id, params.eventId)
    };
  });

  app.put("/events/:eventId/attendance/:userId", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      eventId: z.string().min(1),
      userId: z.string().min(1)
    }).parse(request.params);
    const body = eventAttendanceStatusBodySchema.parse(request.body);

    return {
      attendance: await eventRsvpService.setAttendanceStatus(authUser.id, params.eventId, params.userId, body.status)
    };
  });

  app.get("/bootstrap", async () => {
    const clubs = await clubService.listClubs();
    const firstClubId = clubs[0]?.id;

    return {
      clubs,
      events: firstClubId ? await clubService.listEventsForClub(firstClubId) : [],
      providers: providerService.getProviderStatuses()
    };
  });

  app.get("/me/activities", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      activities: await activityService.listActivitiesForUser(authUser.id)
    };
  });

  app.get("/me/accounts", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      accounts: await accountService.getUserProviderStatus(authUser.id)
    };
  });

  app.get("/me/rsvps", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);

    return {
      eventIds: await eventRsvpService.listRsvpedEventIdsForUser(authUser.id)
    };
  });

  app.post("/me/providers/strava/sync", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const sync = await stravaService.syncUserActivities(authUser.id);

    return {
      imported: sync.imported,
      activities: sync.activities
    };
  });

  app.post("/events/:eventId/rsvp", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      eventId: z.string().min(1)
    }).parse(request.params);

    await eventRsvpService.rsvpToEvent(authUser.id, params.eventId);

    return {
      attending: true
    };
  });

  app.delete("/events/:eventId/rsvp", async (request) => {
    const authUser = await authenticateRequestUser(request.headers.authorization);
    const params = z.object({
      eventId: z.string().min(1)
    }).parse(request.params);

    await eventRsvpService.cancelRsvp(authUser.id, params.eventId);

    return {
      attending: false
    };
  });

  return app;
}

async function main() {
  await ensureDatabaseConnection();
  const app = await buildServer();
  const port = Number(process.env.PORT ?? 4000);

  try {
    await app.listen({
      host: "0.0.0.0",
      port
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
