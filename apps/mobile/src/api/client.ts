import type {
  AdminAuditAccessMode,
  AdminAuditEntry,
  AdminAuditAction,
  AdminAuditTargetType,
  AdminUserSummary,
  AthleteDashboard,
  AthleteVitals,
  ContentReportSummary,
  BrandDealApplicationReview,
  BrandDealOpportunity,
  ChatConversationSummary,
  ChatMessage,
  Club,
  ClubDiscoveryQuery,
  ClubMemberSummary,
  CoachAssignmentPlan,
  CoachAssignment,
  CoachGroupSummary,
  CoachInviteSummary,
  CoachRosterMember,
  CoachWorkspace,
  EventAttendanceStatusSummary,
  CoachVerification,
  EventAttendeeSummary,
  NilPartnerVerification,
  NormalizedActivity,
  PendingCoachVerificationReview,
  PendingNilPartnerVerificationReview,
  PendingPersonalBestReview,
  PreparedAssignmentUpload,
  PreparedChatAttachment,
  ProviderConnectionStatus,
  ProgramMemberReconciliationCandidate,
  RecruitingProgram,
  RecruitingProgramsQuery,
  SocialPost,
  UserDirectoryEntry,
  UserProfile,
  VerifiedPersonalBest
} from "@victorylap/domain";
import { mobileConfig } from "../config";

type BootstrapResponse = {
  clubs: Club[];
  events: {
    id: string;
    clubId: string;
    title: string;
    scheduledAt: string;
    distanceKm: number;
    surface: "road" | "trail" | "track";
    capacity: number;
  }[];
  providers: ProviderConnectionStatus[];
};

type ActivitiesResponse = {
  activities: NormalizedActivity[];
};

type DashboardResponse = {
  dashboard: AthleteDashboard;
};

type VitalsResponse = {
  vitals?: AthleteVitals;
};

type AssignmentsResponse = {
  assignments: CoachAssignment[];
};

type PreparedAssignmentUploadResponse = {
  upload: PreparedAssignmentUpload;
};

type PreparedChatAttachmentResponse = {
  attachment: PreparedChatAttachment;
};

type SocialPostsResponse = {
  posts: SocialPost[];
};

type RecruitingProgramsResponse = {
  programs: RecruitingProgram[];
};

type CoachVerificationResponse = {
  verification?: CoachVerification;
};

type PersonalBestsResponse = {
  personalBests: VerifiedPersonalBest[];
};

type PendingPersonalBestReviewsResponse = {
  pendingReviews: PendingPersonalBestReview[];
};

type PendingCoachVerificationReviewsResponse = {
  pendingVerifications: PendingCoachVerificationReview[];
};

type NilPartnerVerificationResponse = {
  verification?: NilPartnerVerification;
};

type PendingNilPartnerVerificationReviewsResponse = {
  pendingVerifications: PendingNilPartnerVerificationReview[];
};

type BrandDealOpportunitiesResponse = {
  opportunities: BrandDealOpportunity[];
};

type BrandDealApplicationReviewsResponse = {
  applications: BrandDealApplicationReview[];
};

type ContentReportsResponse = {
  reports: ContentReportSummary[];
};

type ChatConversationsResponse = {
  conversations: ChatConversationSummary[];
};

type ChatMessagesResponse = {
  messages: ChatMessage[];
};

type UserDirectoryResponse = {
  users: UserDirectoryEntry[];
};

type AdminUsersResponse = {
  users: AdminUserSummary[];
};

type AdminAuditEntriesResponse = {
  entries: AdminAuditEntry[];
};

type ProgramMemberReconciliationCandidatesResponse = {
  candidates: ProgramMemberReconciliationCandidate[];
};

type AdminAuthInput = {
  accessToken?: string;
  adminReviewKey?: string;
};

type AdminAuditQuery = {
  search?: string;
  action?: AdminAuditAction;
  targetType?: AdminAuditTargetType;
  accessMode?: AdminAuditAccessMode;
  limit?: number;
};

type StravaStartResponse = {
  authorizationUrl: string;
};

type AccountsResponse = {
  accounts: {
    id: string;
    provider: string;
    providerAthleteId: string | null;
    syncStatus: string;
    expiresAt: string | null;
    lastSyncedAt: string | null;
  }[];
};

type ClubMembershipsResponse = {
  clubs: Club[];
  memberships: {
    id: string;
    clubId: string;
    userId: string;
    role: "owner" | "member";
    joinedAt: string;
  }[];
};

type EventsResponse = {
  events: {
    id: string;
    clubId: string;
    title: string;
    scheduledAt: string;
    distanceKm: number;
    surface: "road" | "trail" | "track";
    capacity: number;
    attendeeCount?: number;
  }[];
};

type MembersResponse = {
  members: ClubMemberSummary[];
};

type CoachWorkspaceResponse = {
  workspace: CoachWorkspace;
};

type AttendeesResponse = {
  attendees: EventAttendeeSummary[];
};

type EventAttendanceResponse = {
  attendance: EventAttendanceStatusSummary[];
};

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, 8000);

  const response = await fetch(`${mobileConfig.apiBaseUrl}${path}`, {
    ...init,
    signal: controller.signal
  }).finally(() => {
    clearTimeout(timeout);
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`${response.status}: ${errorText}`);
  }

  return (await response.json()) as T;
}

async function fetchText(path: string, init?: RequestInit): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, 8000);

  const response = await fetch(`${mobileConfig.apiBaseUrl}${path}`, {
    ...init,
    signal: controller.signal
  }).finally(() => {
    clearTimeout(timeout);
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`${response.status}: ${errorText}`);
  }

  return response.text();
}

function createAdminHeaders(auth: AdminAuthInput): HeadersInit {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }

  if (auth.adminReviewKey) {
    headers["x-admin-review-key"] = auth.adminReviewKey;
  }

  return headers;
}

export const apiClient = {
  getClubs(query?: ClubDiscoveryQuery): Promise<{ clubs: Club[] }> {
    const searchParams = new URLSearchParams();

    if (query?.search) {
      searchParams.set("search", query.search);
    }

    if (query?.city) {
      searchParams.set("city", query.city);
    }

    if (query?.skillBand) {
      searchParams.set("skillBand", query.skillBand);
    }

    if (typeof query?.weeklyMileage === "number" && Number.isFinite(query.weeklyMileage)) {
      searchParams.set("weeklyMileage", String(query.weeklyMileage));
    }

    if (query?.sort) {
      searchParams.set("sort", query.sort);
    }

    const queryString = searchParams.toString();

    return fetchJson<{ clubs: Club[] }>(`/clubs${queryString ? `?${queryString}` : ""}`);
  },
  async getProfile(accessToken: string): Promise<{ user: UserProfile }> {
    return fetchJson<{ user: UserProfile }>("/me/profile", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  searchDirectoryUsers(accessToken: string, search?: string): Promise<UserDirectoryResponse> {
    const searchParams = new URLSearchParams();

    if (search?.trim()) {
      searchParams.set("search", search.trim());
    }

    const queryString = searchParams.toString();

    return fetchJson<UserDirectoryResponse>(`/directory/users${queryString ? `?${queryString}` : ""}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  registerPushDevice(
    accessToken: string,
    input: { expoPushToken: string; platform: string; appMode: string }
  ): Promise<{ registered: boolean }> {
    return fetchJson<{ registered: boolean }>("/me/devices/push-token", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getDashboard(accessToken: string): Promise<DashboardResponse> {
    return fetchJson<DashboardResponse>("/me/dashboard", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getVitals(accessToken: string): Promise<VitalsResponse> {
    return fetchJson<VitalsResponse>("/me/vitals", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getAssignments(accessToken: string): Promise<AssignmentsResponse> {
    return fetchJson<AssignmentsResponse>("/me/assignments", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  submitAssignment(
    accessToken: string,
    assignmentId: string,
    input: {
      notes?: string;
      activityIds?: string[];
      uploads?: Array<{
        fileName: string;
        kind: "video" | "image" | "document" | "gps" | "spreadsheet";
        mimeType?: string;
        sizeBytes?: number;
        storageBucket?: string;
        storageObjectPath?: string;
        fileUrl?: string;
      }>;
    }
  ): Promise<{ assignment: CoachAssignment }> {
    return fetchJson<{ assignment: CoachAssignment }>(`/assignments/${assignmentId}/submissions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  prepareAssignmentUpload(
    accessToken: string,
    assignmentId: string,
    input: {
      fileName: string;
      kind: "video" | "image" | "document" | "gps" | "spreadsheet";
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<PreparedAssignmentUploadResponse> {
    return fetchJson<PreparedAssignmentUploadResponse>(`/assignments/${assignmentId}/uploads/prepare`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getSocialPosts(accessToken: string): Promise<SocialPostsResponse> {
    return fetchJson<SocialPostsResponse>("/social/posts", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createSocialPost(
    accessToken: string,
    input: {
      clubId?: string;
      content: string;
      highlightedResult?: string;
      tags?: string[];
      visibility: "team" | "public" | "coaches";
    }
  ): Promise<{ post: SocialPost }> {
    return fetchJson<{ post: SocialPost }>("/social/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  deleteSocialPost(accessToken: string, postId: string): Promise<{ success: boolean }> {
    return fetchJson<{ success: boolean }>(`/social/posts/${postId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getRecruitingPrograms(accessToken: string, query?: RecruitingProgramsQuery): Promise<RecruitingProgramsResponse> {
    const searchParams = new URLSearchParams();

    if (query?.search) {
      searchParams.set("search", query.search);
    }

    if (query?.level && query.level !== "all") {
      searchParams.set("level", query.level);
    }

    if (query?.source && query.source !== "all") {
      searchParams.set("source", query.source);
    }

    if (query?.savedOnly) {
      searchParams.set("savedOnly", "true");
    }

    if (query?.sort) {
      searchParams.set("sort", query.sort);
    }

    if (query?.limit) {
      searchParams.set("limit", String(query.limit));
    }

    const suffix = searchParams.size ? `?${searchParams.toString()}` : "";

    return fetchJson<RecruitingProgramsResponse>(`/recruiting/programs${suffix}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  toggleRecruitingBookmark(accessToken: string, programId: string): Promise<{ bookmarked: boolean }> {
    return fetchJson<{ bookmarked: boolean }>(`/recruiting/programs/${programId}/bookmark`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getCoachVerification(accessToken: string): Promise<CoachVerificationResponse> {
    return fetchJson<CoachVerificationResponse>("/me/coach-verification", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  requestCoachVerification(
    accessToken: string,
    input: { organizationName: string; level: "college" | "pro"; title: string; notes?: string }
  ): Promise<CoachVerificationResponse> {
    return fetchJson<CoachVerificationResponse>("/me/coach-verification/request", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getNilPartnerVerification(accessToken: string): Promise<NilPartnerVerificationResponse> {
    return fetchJson<NilPartnerVerificationResponse>("/me/nil-partner-verification", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  requestNilPartnerVerification(
    accessToken: string,
    input: { organizationName: string; title: string; website?: string; notes?: string }
  ): Promise<NilPartnerVerificationResponse> {
    return fetchJson<NilPartnerVerificationResponse>("/me/nil-partner-verification/request", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getPendingCoachVerifications(auth: AdminAuthInput): Promise<PendingCoachVerificationReviewsResponse> {
    return fetchJson<PendingCoachVerificationReviewsResponse>("/admin/coach-verifications/pending", {
      headers: createAdminHeaders(auth)
    });
  },
  reviewCoachVerification(
    auth: AdminAuthInput,
    userId: string,
    input: { status: "verified" | "rejected"; notes?: string }
  ): Promise<{ verification: CoachVerification }> {
    return fetchJson<{ verification: CoachVerification }>(`/admin/coach-verifications/${userId}/review`, {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getPendingNilPartnerVerifications(auth: AdminAuthInput): Promise<PendingNilPartnerVerificationReviewsResponse> {
    return fetchJson<PendingNilPartnerVerificationReviewsResponse>("/admin/nil-partner-verifications/pending", {
      headers: createAdminHeaders(auth)
    });
  },
  reviewNilPartnerVerification(
    auth: AdminAuthInput,
    userId: string,
    input: { status: "verified" | "rejected"; notes?: string }
  ): Promise<{ verification: NilPartnerVerification }> {
    return fetchJson<{ verification: NilPartnerVerification }>(`/admin/nil-partner-verifications/${userId}/review`, {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getBrandDealOpportunities(accessToken: string): Promise<BrandDealOpportunitiesResponse> {
    return fetchJson<BrandDealOpportunitiesResponse>("/nil/opportunities", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  applyToBrandDeal(
    accessToken: string,
    opportunityId: string,
    input: { pitch: string }
  ): Promise<{ opportunity: BrandDealOpportunity }> {
    return fetchJson<{ opportunity: BrandDealOpportunity }>(`/nil/opportunities/${opportunityId}/apply`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getBrandDealApplications(accessToken: string): Promise<BrandDealApplicationReviewsResponse> {
    return fetchJson<BrandDealApplicationReviewsResponse>("/me/nil/applications", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  reviewBrandDealApplication(
    accessToken: string,
    applicationId: string,
    input: { status: "in_review" | "offered" | "delivering" | "completed" | "paid" | "declined"; notes?: string }
  ): Promise<{ application: BrandDealApplicationReview }> {
    return fetchJson<{ application: BrandDealApplicationReview }>(`/me/nil/applications/${applicationId}/review`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  respondToBrandDealApplication(
    accessToken: string,
    applicationId: string,
    input: { status: "accepted" | "declined" | "withdrawn" }
  ): Promise<{ opportunity: BrandDealOpportunity }> {
    return fetchJson<{ opportunity: BrandDealOpportunity }>(`/me/nil/applications/${applicationId}/decision`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  submitBrandDealProof(
    accessToken: string,
    applicationId: string,
    input: {
      note: string;
      fileUrl?: string;
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<{ opportunity: BrandDealOpportunity }> {
    return fetchJson<{ opportunity: BrandDealOpportunity }>(`/me/nil/applications/${applicationId}/proof`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getOrCreateNilApplicationConversation(
    accessToken: string,
    applicationId: string
  ): Promise<{ conversation: ChatConversationSummary }> {
    return fetchJson<{ conversation: ChatConversationSummary }>(`/me/nil/applications/${applicationId}/conversation`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createBrandDealOpportunityForPartner(
    accessToken: string,
    input: {
      brandName: string;
      campaignTitle: string;
      summary: string;
      compensation: string;
      deliverables: string;
      locationType: string;
      sportFocus: string;
      acceptedRoles: string[];
      applicationDeadline: string;
      complianceNotes?: string;
      disclosureRequired?: boolean;
      termsVersion?: string;
      complianceStatus?: "pending" | "missing_disclosure" | "flagged" | "approved";
      verifiedOrganization?: string;
    }
  ): Promise<{ opportunity: BrandDealOpportunity }> {
    return fetchJson<{ opportunity: BrandDealOpportunity }>("/me/nil/opportunities", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  createBrandDealOpportunity(
    auth: AdminAuthInput,
    input: {
      brandName: string;
      campaignTitle: string;
      summary: string;
      compensation: string;
      deliverables: string;
      locationType: string;
      sportFocus: string;
      acceptedRoles: string[];
      applicationDeadline: string;
      complianceNotes?: string;
      disclosureRequired?: boolean;
      termsVersion?: string;
      complianceStatus?: "pending" | "missing_disclosure" | "flagged" | "approved";
      verifiedOrganization?: string;
    }
  ): Promise<{ opportunity: BrandDealOpportunity }> {
    return fetchJson<{ opportunity: BrandDealOpportunity }>("/admin/nil/opportunities", {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  createContentReport(
    accessToken: string,
    input: {
      targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review";
      targetId: string;
      reason: string;
      details?: string;
    }
  ): Promise<{ report: ContentReportSummary }> {
    return fetchJson<{ report: ContentReportSummary }>("/reports", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getMyContentReports(accessToken: string): Promise<ContentReportsResponse> {
    return fetchJson<ContentReportsResponse>("/me/reports", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getContentReports(auth: AdminAuthInput): Promise<ContentReportsResponse> {
    return fetchJson<ContentReportsResponse>("/admin/reports", {
      headers: createAdminHeaders(auth)
    });
  },
  reviewContentReport(
    auth: AdminAuthInput,
    reportId: string,
    input: { status: "reviewed" | "dismissed" | "actioned"; reviewedNotes?: string }
  ): Promise<{ report: ContentReportSummary }> {
    return fetchJson<{ report: ContentReportSummary }>(`/admin/reports/${reportId}/review`, {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getAdminUsers(auth: AdminAuthInput, search?: string): Promise<AdminUsersResponse> {
    const searchParams = new URLSearchParams();

    if (search?.trim()) {
      searchParams.set("search", search.trim());
    }

    const queryString = searchParams.toString();

    return fetchJson<AdminUsersResponse>(`/admin/users${queryString ? `?${queryString}` : ""}`, {
      headers: createAdminHeaders(auth)
    });
  },
  getAdminAuditEntries(auth: AdminAuthInput, limit?: number): Promise<AdminAuditEntriesResponse> {
    const searchParams = new URLSearchParams();

    if (typeof limit === "number" && Number.isFinite(limit)) {
      searchParams.set("limit", String(limit));
    }

    const queryString = searchParams.toString();

    return fetchJson<AdminAuditEntriesResponse>(`/admin/audit${queryString ? `?${queryString}` : ""}`, {
      headers: createAdminHeaders(auth)
    });
  },
  getFilteredAdminAuditEntries(auth: AdminAuthInput, query?: AdminAuditQuery): Promise<AdminAuditEntriesResponse> {
    const searchParams = new URLSearchParams();

    if (query?.search?.trim()) {
      searchParams.set("search", query.search.trim());
    }

    if (query?.action) {
      searchParams.set("action", query.action);
    }

    if (query?.targetType) {
      searchParams.set("targetType", query.targetType);
    }

    if (query?.accessMode) {
      searchParams.set("accessMode", query.accessMode);
    }

    if (typeof query?.limit === "number" && Number.isFinite(query.limit)) {
      searchParams.set("limit", String(query.limit));
    }

    const queryString = searchParams.toString();

    return fetchJson<AdminAuditEntriesResponse>(`/admin/audit${queryString ? `?${queryString}` : ""}`, {
      headers: createAdminHeaders(auth)
    });
  },
  exportAdminAuditEntriesCsv(auth: AdminAuthInput, query?: AdminAuditQuery): Promise<string> {
    const searchParams = new URLSearchParams();

    if (query?.search?.trim()) {
      searchParams.set("search", query.search.trim());
    }

    if (query?.action) {
      searchParams.set("action", query.action);
    }

    if (query?.targetType) {
      searchParams.set("targetType", query.targetType);
    }

    if (query?.accessMode) {
      searchParams.set("accessMode", query.accessMode);
    }

    if (typeof query?.limit === "number" && Number.isFinite(query.limit)) {
      searchParams.set("limit", String(query.limit));
    }

    const queryString = searchParams.toString();

    return fetchText(`/admin/audit/export${queryString ? `?${queryString}` : ""}`, {
      headers: createAdminHeaders(auth)
    });
  },
  setAdminUserStatus(
    auth: AdminAuthInput,
    userId: string,
    input: { isAdmin: boolean }
  ): Promise<{ user: AdminUserSummary }> {
    return fetchJson<{ user: AdminUserSummary }>(`/admin/users/${userId}/role`, {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getProgramMemberReconciliationCandidates(
    auth: AdminAuthInput,
    search?: string
  ): Promise<ProgramMemberReconciliationCandidatesResponse> {
    const searchParams = new URLSearchParams();

    if (search?.trim()) {
      searchParams.set("search", search.trim());
    }

    const queryString = searchParams.toString();

    return fetchJson<ProgramMemberReconciliationCandidatesResponse>(
      `/admin/program-members/reconciliation-candidates${queryString ? `?${queryString}` : ""}`,
      {
        headers: createAdminHeaders(auth)
      }
    );
  },
  mergeProgramMembers(
    auth: AdminAuthInput,
    input: { targetMemberId: string; sourceMemberId: string }
  ): Promise<{ merged: boolean }> {
    return fetchJson<{ merged: boolean }>("/admin/program-members/merge", {
      method: "POST",
      headers: {
        ...createAdminHeaders(auth),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getPersonalBests(accessToken: string): Promise<PersonalBestsResponse> {
    return fetchJson<PersonalBestsResponse>("/me/personal-bests", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createPersonalBest(
    accessToken: string,
    input: { eventName: string; mark: string; season?: string; sourceNote?: string }
  ): Promise<{ personalBest: VerifiedPersonalBest }> {
    return fetchJson<{ personalBest: VerifiedPersonalBest }>("/me/personal-bests", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getPendingPersonalBestReviews(accessToken: string): Promise<PendingPersonalBestReviewsResponse> {
    return fetchJson<PendingPersonalBestReviewsResponse>("/coach/personal-bests/pending", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  verifyPersonalBest(
    accessToken: string,
    personalBestId: string,
    input: { status: "verified" | "rejected"; sourceNote?: string }
  ): Promise<{ personalBest: VerifiedPersonalBest }> {
    return fetchJson<{ personalBest: VerifiedPersonalBest }>(`/personal-bests/${personalBestId}/verify`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  createRecruitingProgram(
    accessToken: string,
    input: {
      schoolName: string;
      level: "college" | "pro";
      division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
      city: string;
      state: string;
      conference: string;
      website?: string;
      coachContactName?: string;
      coachContactEmail?: string;
      admissionsContactEmail?: string;
      admissionsContactUrl?: string;
      crossCountryFocus: string;
      cultureNote: string;
      rosterSize: number;
      standards: Array<{ eventName: string; mark: string; category: "target" | "development" | "walk_on" }>;
    }
  ): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>("/recruiting/programs", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  updateRecruitingProgram(
    accessToken: string,
    programId: string,
    input: {
      schoolName: string;
      level: "college" | "pro";
      division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
      city: string;
      state: string;
      conference: string;
      website?: string;
      coachContactName?: string;
      coachContactEmail?: string;
      admissionsContactEmail?: string;
      admissionsContactUrl?: string;
      crossCountryFocus: string;
      cultureNote: string;
      rosterSize: number;
      standards: Array<{ eventName: string; mark: string; category: "target" | "development" | "walk_on" }>;
    }
  ): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>(`/recruiting/programs/${programId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  createRecruitingProgramReview(
    accessToken: string,
    programId: string,
    input: {
      rating: number;
      body: string;
      anonymous?: boolean;
    }
  ): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>(`/recruiting/programs/${programId}/reviews`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  claimRecruitingProgram(accessToken: string, programId: string): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>(`/recruiting/programs/${programId}/claim`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  claimRecruitingProgramMember(accessToken: string, memberProfileId: string): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>(`/recruiting/members/${memberProfileId}/claim`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  updateRecruitingProgramMemberProfile(
    accessToken: string,
    memberProfileId: string,
    input: {
      favoriteMovie?: string;
      favoriteAthlete?: string;
      personalNote?: string;
    }
  ): Promise<{ program: RecruitingProgram }> {
    return fetchJson<{ program: RecruitingProgram }>(`/recruiting/members/${memberProfileId}/profile`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getChatConversations(accessToken: string): Promise<ChatConversationsResponse> {
    return fetchJson<ChatConversationsResponse>("/me/chat/conversations", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createChatConversation(
    accessToken: string,
    input: {
      title?: string;
      type: "team" | "recruiting";
      clubId?: string;
      participantUserIds: string[];
    }
  ): Promise<{ conversation: ChatConversationSummary }> {
    return fetchJson<{ conversation: ChatConversationSummary }>("/me/chat/conversations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getChatMessages(accessToken: string, conversationId: string): Promise<ChatMessagesResponse> {
    return fetchJson<ChatMessagesResponse>(`/chat/conversations/${conversationId}/messages`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  markChatConversationRead(accessToken: string, conversationId: string): Promise<{ read: boolean }> {
    return fetchJson<{ read: boolean }>(`/chat/conversations/${conversationId}/read`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  sendChatMessage(
    accessToken: string,
    conversationId: string,
    input: {
      body?: string;
      attachments?: Array<{
        fileName: string;
        kind: "video" | "image" | "document" | "gps" | "spreadsheet";
        mimeType?: string;
        sizeBytes?: number;
        storageBucket?: string;
        storageObjectPath?: string;
        fileUrl?: string;
      }>;
    }
  ): Promise<{ message: ChatMessage }> {
    return fetchJson<{ message: ChatMessage }>(`/chat/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  prepareChatAttachment(
    accessToken: string,
    conversationId: string,
    input: {
      fileName: string;
      kind: "video" | "image" | "document" | "gps" | "spreadsheet";
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<PreparedChatAttachmentResponse> {
    return fetchJson<PreparedChatAttachmentResponse>(`/chat/conversations/${conversationId}/attachments/prepare`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  async upsertProfile(
    accessToken: string,
    input: { displayName: string; homeCity: string; shareOnlineStatus?: boolean; weeklyMileageTarget?: number }
  ): Promise<{ user: UserProfile }> {
    return fetchJson<{ user: UserProfile }>("/me/profile", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  getBootstrap(): Promise<BootstrapResponse> {
    return fetchJson<BootstrapResponse>("/bootstrap");
  },
  getClubEvents(clubId: string): Promise<EventsResponse> {
    return fetchJson<EventsResponse>(`/clubs/${clubId}/events`);
  },
  getClubMembers(clubId: string): Promise<MembersResponse> {
    return fetchJson<MembersResponse>(`/clubs/${clubId}/members`);
  },
  getCoachWorkspace(accessToken: string, clubId: string): Promise<CoachWorkspaceResponse> {
    return fetchJson<CoachWorkspaceResponse>(`/clubs/${clubId}/coach/workspace`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getEventAttendees(eventId: string): Promise<AttendeesResponse> {
    return fetchJson<AttendeesResponse>(`/events/${eventId}/attendees`);
  },
  getEventAttendance(accessToken: string, eventId: string): Promise<EventAttendanceResponse> {
    return fetchJson<EventAttendanceResponse>(`/events/${eventId}/attendance`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  setEventAttendanceStatus(
    accessToken: string,
    eventId: string,
    userId: string,
    status: EventAttendanceStatusSummary["status"] | null
  ): Promise<{ attendance: EventAttendanceStatusSummary }> {
    return fetchJson<{ attendance: EventAttendanceStatusSummary }>(`/events/${eventId}/attendance/${userId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        status
      })
    });
  },
  createClub(
    accessToken: string,
    input: { name: string; description: string; city: string }
  ): Promise<{ club: Club }> {
    return fetchJson<{ club: Club }>("/me/clubs", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...input,
        latitude: 34.0522,
        longitude: -118.2437,
        skillBand: "intermediate",
        paceMin: 8,
        paceMax: 10,
        weeklyMileageMin: 10,
        weeklyMileageMax: 40,
        visibility: "public"
      })
    });
  },
  updateClub(
    accessToken: string,
    clubId: string,
    input: { name: string; description: string; city: string }
  ): Promise<{ club: Club }> {
    return fetchJson<{ club: Club }>(`/clubs/${clubId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...input,
        latitude: 34.0522,
        longitude: -118.2437,
        skillBand: "intermediate",
        paceMin: 8,
        paceMax: 10,
        weeklyMileageMin: 10,
        weeklyMileageMax: 40,
        visibility: "public"
      })
    });
  },
  getMyClubs(accessToken: string): Promise<ClubMembershipsResponse> {
    return fetchJson<ClubMembershipsResponse>("/me/clubs", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  joinClub(accessToken: string, clubId: string): Promise<{ joined: boolean }> {
    return fetchJson<{ joined: boolean }>(`/clubs/${clubId}/join`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  leaveClub(accessToken: string, clubId: string): Promise<{ joined: boolean }> {
    return fetchJson<{ joined: boolean }>(`/clubs/${clubId}/join`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  transferClubOwnership(accessToken: string, clubId: string, nextOwnerId: string): Promise<{ club: Club }> {
    return fetchJson<{ club: Club }>(`/clubs/${clubId}/transfer-ownership`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        nextOwnerId
      })
    });
  },
  removeClubMember(accessToken: string, clubId: string, memberUserId: string): Promise<{ removed: boolean }> {
    return fetchJson<{ removed: boolean }>(`/clubs/${clubId}/members/${memberUserId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  deleteClub(accessToken: string, clubId: string): Promise<{ deleted: boolean }> {
    return fetchJson<{ deleted: boolean }>(`/clubs/${clubId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createEvent(
    accessToken: string,
    clubId: string,
    input: { title: string; scheduledAt: string; distanceKm: number }
  ): Promise<{
    event: {
      id: string;
      clubId: string;
      title: string;
      scheduledAt: string;
      distanceKm: number;
      surface: "road" | "trail" | "track";
      capacity: number;
    };
  }> {
    return fetchJson(`/clubs/${clubId}/events`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...input,
        surface: "road",
        capacity: 30
      })
    });
  },
  deleteEvent(accessToken: string, eventId: string): Promise<{ deleted: boolean }> {
    return fetchJson<{ deleted: boolean }>(`/events/${eventId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  createCoachGroup(
    accessToken: string,
    clubId: string,
    input: { name: string; parentGroupId?: string }
  ): Promise<{ group: CoachGroupSummary }> {
    return fetchJson<{ group: CoachGroupSummary }>(`/clubs/${clubId}/coach/groups`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  toggleCoachGroupMember(
    accessToken: string,
    clubId: string,
    groupId: string,
    memberUserId: string
  ): Promise<{ updated: boolean }> {
    return fetchJson<{ updated: boolean }>(`/clubs/${clubId}/coach/groups/${groupId}/members`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        memberUserId
      })
    });
  },
  updateCoachMemberNotes(
    accessToken: string,
    clubId: string,
    memberUserId: string,
    coachNotes: string
  ): Promise<{ member: CoachRosterMember }> {
    return fetchJson<{ member: CoachRosterMember }>(`/clubs/${clubId}/coach/members/${memberUserId}/notes`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        coachNotes
      })
    });
  },
  createCoachInvite(
    accessToken: string,
    clubId: string,
    input: { athleteName: string; contact: string; groupIds: string[] }
  ): Promise<{ invite: CoachInviteSummary }> {
    return fetchJson<{ invite: CoachInviteSummary }>(`/clubs/${clubId}/coach/invites`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  createCoachAssignment(
    accessToken: string,
    clubId: string,
    input: {
      title: string;
      description: string;
      dueAt: string;
      type: CoachAssignment["type"];
      kind: CoachAssignment["kind"];
      externalUrl?: string;
      selectedAll: boolean;
      selectedGroupIds: string[];
      selectedMemberIds: string[];
    }
  ): Promise<{ assignment: CoachAssignmentPlan }> {
    return fetchJson<{ assignment: CoachAssignmentPlan }>(`/clubs/${clubId}/coach/assignments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });
  },
  reviewCoachAssignmentSubmission(
    accessToken: string,
    clubId: string,
    assignmentId: string,
    input: {
      athleteId: string;
      coachReviewNote?: string;
    }
  ): Promise<{ assignment: CoachAssignmentPlan }> {
    return fetchJson<{ assignment: CoachAssignmentPlan }>(
      `/clubs/${clubId}/coach/assignments/${assignmentId}/review`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(input)
      }
    );
  },
  getActivities(accessToken: string): Promise<ActivitiesResponse> {
    return fetchJson<ActivitiesResponse>("/me/activities", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getAccounts(accessToken: string): Promise<AccountsResponse> {
    return fetchJson<AccountsResponse>("/me/accounts", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getMyRsvps(accessToken: string): Promise<{ eventIds: string[] }> {
    return fetchJson<{ eventIds: string[] }>("/me/rsvps", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  getStravaAuthorizationUrl(accessToken: string, redirectUri?: string): Promise<StravaStartResponse> {
    const searchParams = new URLSearchParams();

    if (redirectUri) {
      searchParams.set("redirectUri", redirectUri);
    }

    const queryString = searchParams.toString();

    return fetchJson<StravaStartResponse>(`/me/providers/strava/start${queryString ? `?${queryString}` : ""}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  syncStrava(accessToken: string): Promise<{ imported: number; activities: NormalizedActivity[] }> {
    return fetchJson<{ imported: number; activities: NormalizedActivity[] }>(
      "/me/providers/strava/sync",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );
  },
  rsvpToEvent(accessToken: string, eventId: string): Promise<{ attending: boolean }> {
    return fetchJson<{ attending: boolean }>(`/events/${eventId}/rsvp`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  },
  cancelRsvp(accessToken: string, eventId: string): Promise<{ attending: boolean }> {
    return fetchJson<{ attending: boolean }>(`/events/${eventId}/rsvp`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  }
};
