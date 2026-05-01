export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type ActivityVisibility = "private" | "followers" | "public";
export type ProviderName = "strava" | "garmin" | "coros";
export type StressLevel = "low" | "moderate" | "high";
export type InjuryStatus = "healthy" | "monitoring" | "rehab";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type RecruitingLevel = "college" | "pro";
export type BrandDealOpportunityStatus = "open" | "paused" | "closed";
export type BrandDealApplicationStatus =
  | "submitted"
  | "in_review"
  | "offered"
  | "accepted"
  | "delivering"
  | "proof_submitted"
  | "completed"
  | "paid"
  | "declined"
  | "withdrawn";
export type NilComplianceStatus = "pending" | "missing_disclosure" | "flagged" | "approved";
export type NilPaymentStatus = "not_applicable" | "pending" | "scheduled" | "paid" | "disputed";
export type ReportTargetType = "chat_message" | "social_post" | "brand_deal_application" | "program_review";
export type ReportStatus = "open" | "reviewed" | "dismissed" | "actioned";
export type AdminAuditAction =
  | "admin_role_granted"
  | "admin_role_removed"
  | "coach_verification_reviewed"
  | "nil_partner_verification_reviewed"
  | "brand_deal_published"
  | "content_report_reviewed"
  | "program_member_reconciled";
export type AdminAuditTargetType =
  | "user"
  | "coach_verification"
  | "nil_partner_verification"
  | "brand_deal_opportunity"
  | "content_report"
  | "program_member";
export type AdminAuditOutcome =
  | "granted"
  | "removed"
  | "verified"
  | "rejected"
  | "published"
  | "reviewed"
  | "dismissed"
  | "actioned"
  | "merged";
export type AdminAuditAccessMode = "account" | "key";
export type AssignmentType =
  | "easy_run"
  | "tempo"
  | "track_session"
  | "long_run"
  | "strength"
  | "race_prep"
  | "recovery";
export type AssignmentKind = "training" | "upload";
export type AssignmentStatus = "assigned" | "in_progress" | "submitted" | "reviewed";
export type UploadKind = "video" | "image" | "document" | "gps" | "spreadsheet";
export type UploadStatus = "uploaded" | "processing" | "reviewed";
export type SocialVisibility = "team" | "public" | "coaches";
export type RecruitingDivision = "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
export type RecruitingCategory = "target" | "development" | "walk_on";
export type ChatConversationType = "team" | "recruiting";
export type ChatParticipantRole = "coach" | "athlete" | "recruit" | "partner";

export type UserProfile = {
  id: string;
  email: string;
  displayName: string;
  homeCity: string;
  isAdmin: boolean;
  shareOnlineStatus: boolean;
  weeklyMileageTarget: number;
  preferredPaceMinPerMile: [number, number];
  experienceLevel: ExperienceLevel;
  preferredDistancesKm: number[];
};

export type UserDirectoryEntry = {
  id: string;
  displayName: string;
  homeCity: string;
  experienceLevel: ExperienceLevel;
};

export type AdminUserSummary = {
  id: string;
  email: string;
  displayName: string;
  homeCity: string;
  experienceLevel: ExperienceLevel;
  isAdmin: boolean;
};

export type AdminAuditEntry = {
  id: string;
  actorUserId?: string;
  actorLabel: string;
  accessMode: AdminAuditAccessMode;
  action: AdminAuditAction;
  outcome: AdminAuditOutcome;
  targetType: AdminAuditTargetType;
  targetId: string;
  targetLabel: string;
  details?: string;
  createdAt: string;
};

export type ProgramMemberReconciliationCandidateMember = {
  id: string;
  displayName: string;
  classYear?: string;
  hometown?: string;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember: boolean;
  claimedByUserId?: string;
  claimedByName?: string;
  nameAliases: string[];
  sourceTypes: string[];
  marksPreview: Array<{
    eventName: string;
    mark: string;
    sourceType?: string;
  }>;
};

export type ProgramMemberReconciliationCandidate = {
  id: string;
  programId: string;
  schoolName: string;
  division: RecruitingDivision;
  state: string;
  matchReason: string;
  leftMember: ProgramMemberReconciliationCandidateMember;
  rightMember: ProgramMemberReconciliationCandidateMember;
};

export type AthleteVitals = {
  id: string;
  userId: string;
  restingHeartRate?: number;
  maxHeartRate?: number;
  sleepHours?: number;
  hydrationLiters?: number;
  sorenessLevel: number;
  stressLevel: StressLevel;
  injuryStatus: InjuryStatus;
  capturedAt: string;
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
  id: string;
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

export type Team = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  city: string;
  latitude: number;
  longitude: number;
  skillBand: ExperienceLevel;
  typicalPaceMinPerMile: [number, number];
  weeklyMileageBand: [number, number];
  visibility: "public" | "private";
  memberCount?: number;
};

export type Club = Team;

export type MeetEvent = {
  id: string;
  clubId: string;
  title: string;
  scheduledAt: string;
  distanceKm: number;
  surface: "road" | "trail" | "track";
  capacity: number;
  attendeeCount?: number;
};

export type Event = MeetEvent;

export type TeamDiscoveryQuery = {
  search?: string;
  city?: string;
  skillBand?: ExperienceLevel;
  weeklyMileage?: number;
  sort?: "recommended" | "name";
};

export type ClubDiscoveryQuery = TeamDiscoveryQuery;

export type ProviderConnectionStatus = {
  provider: ProviderName;
  available: boolean;
  status: "available" | "partner_approval_required" | "planned";
  notes?: string;
};

export type ClubMembership = {
  id: string;
  clubId: string;
  userId: string;
  role: "owner" | "member";
  joinedAt: string;
};

export type ClubMemberSummary = {
  userId: string;
  displayName: string;
  homeCity: string;
  role: "owner" | "member";
  joinedAt: string;
};

export type CoachDisciplineRole = "mid_distance" | "long_distance" | "cross_country" | "sprinter";
export type CoachAttendanceStatus = "confirmed" | "absent" | "excused";

export type CoachGroupSummary = {
  id: string;
  name: string;
  label: string;
  parentGroupId?: string;
};

export type CoachInviteSummary = {
  id: string;
  athleteName: string;
  contact: string;
  groupIds: string[];
  groupLabels: string[];
  createdAt: string;
};

export type CoachRosterMember = {
  userId: string;
  displayName: string;
  homeCity: string;
  membershipRole: "owner" | "member";
  discipline: CoachDisciplineRole;
  weeklyMileageMiles: number;
  groupIds: string[];
  groupLabels: string[];
  coachNotes?: string;
  coachNotesUpdatedAt?: string;
  coachNotesUpdatedByLabel?: string;
};

export type CoachAssignmentPlan = {
  id: string;
  title: string;
  description: string;
  dueAt: string;
  type: AssignmentType;
  kind: AssignmentKind;
  targetLabels: string[];
  recipientCount: number;
  completedAthleteNames: string[];
  submissionSummaries: CoachAssignmentSubmissionSummary[];
  externalUrl?: string;
};

export type CoachAssignmentSubmissionSummary = {
  athleteId: string;
  athleteName: string;
  status: AssignmentStatus;
  submittedAt?: string;
  reviewedAt?: string;
  coachReviewNote?: string;
};

export type CoachWorkspace = {
  groups: CoachGroupSummary[];
  invites: CoachInviteSummary[];
  rosterMembers: CoachRosterMember[];
  assignments: CoachAssignmentPlan[];
};

export type EventAttendeeSummary = {
  userId: string;
  displayName: string;
  homeCity: string;
  rsvpedAt: string;
  attendanceStatus?: CoachAttendanceStatus;
  attendanceMarkedAt?: string;
  attendanceMarkedByLabel?: string;
};

export type EventAttendanceStatusSummary = {
  userId: string;
  displayName: string;
  homeCity: string;
  hasRsvp: boolean;
  status?: CoachAttendanceStatus;
  markedAt?: string;
  markedByLabel?: string;
};

export type AssignmentUpload = {
  id: string;
  submissionId: string;
  athleteId: string;
  fileName: string;
  fileUrl: string;
  kind: UploadKind;
  status: UploadStatus;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt: string;
};

export type PreparedAssignmentUpload = {
  bucket: string;
  objectPath: string;
  token: string;
  signedUploadUrl: string;
  fileName: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
};

export type ChatMessageAttachment = {
  id: string;
  messageId: string;
  uploaderId: string;
  fileName: string;
  fileUrl: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt: string;
};

export type PreparedChatAttachment = {
  bucket: string;
  objectPath: string;
  token: string;
  signedUploadUrl: string;
  fileName: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
};

export type CoachAssignment = {
  id: string;
  clubId: string;
  title: string;
  description: string;
  dueAt: string;
  type: AssignmentType;
  kind: AssignmentKind;
  externalUrl?: string;
  coachName: string;
  status: AssignmentStatus;
  notes?: string;
  reviewedAt?: string;
  coachReviewNote?: string;
  linkedActivities: NormalizedActivity[];
  availableActivities: NormalizedActivity[];
  uploads: AssignmentUpload[];
};

export type SocialPost = {
  id: string;
  authorId: string;
  authorName: string;
  teamName?: string;
  content: string;
  highlightedResult?: string;
  tags: string[];
  visibility: SocialVisibility;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

export type RecruitingStandard = {
  id: string;
  eventName: string;
  mark: string;
  category: RecruitingCategory;
};

export type RecruitingProgramContact = {
  website?: string;
  coachName?: string;
  coachEmail?: string;
  coaches?: RecruitingProgramCoach[];
  admissionsEmail?: string;
  admissionsUrl?: string;
};

export type RecruitingProgramCoach = {
  name: string;
  title?: string;
  email?: string;
  phone?: string;
};

export type RecruitingProgramReview = {
  id: string;
  authorUserId: string;
  authorLabel: string;
  rating: number;
  body: string;
  anonymous: boolean;
  verifiedClaim: boolean;
  createdAt: string;
  isAuthoredByCurrentUser?: boolean;
};

export type RecruitingProgramMemberMark = {
  id: string;
  eventName: string;
  mark: string;
  sourceType?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  importedAt?: string;
};

export type RecruitingProgramMember = {
  id: string;
  displayName: string;
  classYear?: string;
  hometown?: string;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember: boolean;
  claimStatus: "unclaimed" | "claimed" | "claimed_by_you";
  claimedByUserId?: string;
  claimedByName?: string;
  favoriteMovie?: string;
  favoriteAthlete?: string;
  personalNote?: string;
  marks: RecruitingProgramMemberMark[];
};

export type RecruitingProgramEstimatedBand = {
  eventName: string;
  topMark: string;
  medianMark: string;
  floorMark: string;
  sourceEvents: string[];
  sampleSize: number;
};

export type RecruitingProgramDataStatus =
  | "verified_program"
  | "official_results"
  | "identity_enriched"
  | "directory_only";

export type RecruitingProgramCompareMetrics = {
  freshmanEntryBand?: string;
  sourceLabel: string;
  dataStatus: RecruitingProgramDataStatus;
  reviewCount: number;
  verifiedReviewCount: number;
  currentMemberCount: number;
  claimedMemberCount: number;
  entryBandStatus: "verified" | "estimated" | "missing";
  contactLevel: "coach_and_admissions" | "coach_only" | "admissions_only" | "website_only" | "limited";
  completenessScore: number;
  completenessTier: "complete" | "strong" | "developing" | "minimal";
  missingSignals: Array<
    | "missing_entry_bands"
    | "missing_direct_contacts"
    | "missing_admissions_contact"
    | "missing_current_roster"
    | "missing_program_notes"
    | "missing_reviews"
  >;
};

export type RecruitingProgramsQuery = {
  search?: string;
  level?: "all" | RecruitingLevel;
  source?: "all" | RecruitingProgramDataStatus;
  savedOnly?: boolean;
  sort?: "recommended" | "alphabetical";
  limit?: number;
};

export type RecruitingProgram = {
  id: string;
  schoolName: string;
  level: RecruitingLevel;
  division: RecruitingDivision;
  city: string;
  state: string;
  conference: string;
  contacts: RecruitingProgramContact;
  crossCountryFocus: string;
  cultureNote: string;
  rosterSize: number;
  verificationStatus: VerificationStatus;
  providedByCoachName?: string;
  providedByOrganization?: string;
  editableByCoach: boolean;
  claimableByCoach?: boolean;
  linkedClubId?: string;
  linkedClubName?: string;
  standardsSource: "verified_program" | "estimated_roster";
  standards: RecruitingStandard[];
  estimatedBands: RecruitingProgramEstimatedBand[];
  compareMetrics: RecruitingProgramCompareMetrics;
  members: RecruitingProgramMember[];
  reviews: RecruitingProgramReview[];
  isBookmarked?: boolean;
};

export type CoachVerification = {
  id: string;
  userId: string;
  organizationName: string;
  level: RecruitingLevel;
  title: string;
  status: VerificationStatus;
  verifiedAt?: string;
  notes?: string;
};

export type VerifiedPersonalBest = {
  id: string;
  userId: string;
  eventName: string;
  mark: string;
  season?: string;
  status: VerificationStatus;
  verifiedByName?: string;
  sourceNote?: string;
  updatedAt: string;
};

export type PendingPersonalBestReview = {
  id: string;
  athleteId: string;
  athleteName: string;
  eventName: string;
  mark: string;
  season?: string;
  sourceNote?: string;
  updatedAt: string;
};

export type PendingCoachVerificationReview = {
  userId: string;
  displayName: string;
  email: string;
  organizationName: string;
  level: RecruitingLevel;
  title: string;
  notes?: string;
  updatedAt: string;
};

export type NilPartnerVerification = {
  id: string;
  userId: string;
  organizationName: string;
  title: string;
  website?: string;
  status: VerificationStatus;
  verifiedAt?: string;
  notes?: string;
};

export type PendingNilPartnerVerificationReview = {
  userId: string;
  displayName: string;
  email: string;
  organizationName: string;
  title: string;
  website?: string;
  notes?: string;
  updatedAt: string;
};

export type BrandDealOpportunity = {
  id: string;
  brandName: string;
  campaignTitle: string;
  summary: string;
  compensation: string;
  deliverables: string;
  locationType: string;
  sportFocus: string;
  acceptedRoles: string[];
  applicationDeadline: string;
  status: BrandDealOpportunityStatus;
  complianceStatus: NilComplianceStatus;
  complianceNotes?: string;
  disclosureRequired: boolean;
  termsVersion?: string;
  flagged: boolean;
  flagReason?: string;
  verifiedOrganization?: string;
  applicationId?: string;
  applicationStatus?: BrandDealApplicationStatus;
  applicationComplianceStatus?: NilComplianceStatus;
  applicationPaymentStatus?: NilPaymentStatus;
  applicationOfferTermsVersion?: string;
  athleteAcceptedTermsVersion?: string;
  applicationStatusNotes?: string;
  applicationDeliverableProofNote?: string;
  applicationDeliverableProofFileName?: string;
  applicationAcceptedAt?: string;
  applicationCompletedAt?: string;
  applicationPaidAt?: string;
};

export type BrandDealApplicationReview = {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  brandName: string;
  applicantUserId: string;
  applicantName: string;
  applicantEmail: string;
  pitch: string;
  status: BrandDealApplicationStatus;
  complianceStatus: NilComplianceStatus;
  paymentStatus: NilPaymentStatus;
  offerTermsVersion?: string;
  athleteAcceptedTermsVersion?: string;
  statusNotes?: string;
  deliverableProofNote?: string;
  deliverableProofUrl?: string;
  deliverableProofFileName?: string;
  deliverableProofMimeType?: string;
  deliverableProofSizeBytes?: number;
  acceptedAt?: string;
  declinedAt?: string;
  completedAt?: string;
  paidAt?: string;
  updatedAt: string;
};

export type ContentReportSummary = {
  id: string;
  reporterUserId: string;
  reporterName: string;
  targetType: ReportTargetType;
  targetId: string;
  targetSummary: string;
  reason: string;
  details?: string;
  status: ReportStatus;
  reviewedNotes?: string;
  updatedAt: string;
};

export type ChatParticipant = {
  userId: string;
  displayName: string;
  role: ChatParticipantRole;
  lastReadAt?: string;
  isOnline?: boolean;
  onlineStatusVisible?: boolean;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  attachments: ChatMessageAttachment[];
  createdAt: string;
};

export type ChatConversationSummary = {
  id: string;
  title: string;
  type: ChatConversationType;
  clubId?: string;
  nilApplicationId?: string;
  participants: ChatParticipant[];
  latestMessage?: ChatMessage;
  unreadCount: number;
  updatedAt: string;
};

export type AthleteDashboard = {
  athlete: UserProfile;
  vitals?: AthleteVitals;
  recentActivities: NormalizedActivity[];
  activeAssignments: number;
  uploadQueueCount: number;
  recruitingBookmarkCount: number;
  unreadSocialHighlights: number;
  unreadChatCount: number;
  pendingPersonalBestCount: number;
  pendingTeamReviewCount: number;
  coachVerificationStatus?: VerificationStatus;
  nextEvent?: MeetEvent;
};
