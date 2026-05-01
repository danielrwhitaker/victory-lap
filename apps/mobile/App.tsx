import React, { useEffect, useRef, useState } from "react";
import { AppState, Linking, Modal, Pressable, SafeAreaView, ScrollView, Share, StatusBar, StyleSheet, View, Text } from "react-native";
import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import type {
  AdminAuditAccessMode,
  AdminAuditEntry,
  AdminAuditAction,
  AdminAuditTargetType,
  AdminUserSummary,
  AthleteDashboard,
  BrandDealApplicationReview,
  BrandDealOpportunity,
  ChatConversationSummary,
  ChatMessage,
  Club,
  ClubMemberSummary,
  ContentReportSummary,
  CoachAssignment,
  CoachAttendanceStatus,
  CoachVerification,
  Event,
  EventAttendanceStatusSummary,
  EventAttendeeSummary,
  ExperienceLevel,
  NilPartnerVerification,
  NormalizedActivity,
  PendingCoachVerificationReview,
  PendingNilPartnerVerificationReview,
  PendingPersonalBestReview,
  ProgramMemberReconciliationCandidate,
  RecruitingDivision,
  RecruitingProgram,
  RecruitingProgramsQuery,
  SocialPost,
  UploadKind,
  UserDirectoryEntry,
  UserProfile,
  VerifiedPersonalBest
} from "@victorylap/domain";
import type { Session } from "@supabase/supabase-js";
import { apiClient } from "./src/api/client";
import {
  createMobileRuntimeConfig,
  MobileRuntimeConfigContext,
  mobileConfig,
  type AppPresentationMode
} from "./src/config";
import { AuthScreen } from "./src/features/athlete/auth-screen";
import { AssignmentsScreen } from "./src/features/athlete/assignments-screen";
import { AdminScreen } from "./src/features/athlete/admin-screen";
import { ChatScreen } from "./src/features/athlete/chat-screen";
import { DashboardScreen } from "./src/features/athlete/dashboard-screen";
import { DealsScreen } from "./src/features/athlete/deals-screen";
import { DevOptionsScreen } from "./src/features/athlete/dev-options-screen";
import { ProfileScreen } from "./src/features/athlete/profile-screen";
import { RecruitingScreen } from "./src/features/athlete/recruiting-screen";
import { SocialScreen } from "./src/features/athlete/social-screen";
import { TeamScreen } from "./src/features/athlete/team-screen";
import { AppShellHeader } from "./src/features/navigation/app-shell-header";
import { BottomNav, type AppTab } from "./src/features/navigation/bottom-nav";
import { ExtrasMenu } from "./src/features/navigation/extras-menu";
import { StatusPanel } from "./src/features/home/status-panel";
import { Notifications, registerForNotificationsAsync, scheduleLocalNotificationAsync } from "./src/lib/notifications";
import { createRealtimeUrl, type RealtimeClientMessage, type RealtimeMessage } from "./src/lib/realtime";
import { buildSampleSessionOverlay } from "./src/lib/sample-data";
import { supabase } from "./src/lib/supabase";

type AuthMode = "signin" | "signup";

const defaultUploadKind: UploadKind = "video";
const typingIndicatorDurationMs = 2500;
const typingThrottleMs = 1200;
const defaultRecruitingProgramsQuery: RecruitingProgramsQuery = {
  level: "all",
  source: "all",
  savedOnly: false,
  sort: "recommended",
  limit: 60
};

type ChatMessageView = ChatMessage & {
  deliveryStatus?: "sending" | "failed";
};

type AssignmentUploadDraft = {
  uri: string;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
};

type PreviewRole = "athlete" | "coach" | "organizer" | "admin";
type CoachDisciplineRole = "mid_distance" | "long_distance" | "cross_country" | "sprinter";

type PreviewDevSettings = {
  activeRole: PreviewRole;
  showOperationalPanels: boolean;
};

const defaultPreviewDevSettings: PreviewDevSettings = {
  activeRole: "athlete",
  showOperationalPanels: true
};

type PreviewCoachGroup = {
  id: string;
  name: string;
  parentId?: string;
};

type PreviewCoachMemberProfile = {
  discipline: CoachDisciplineRole;
  groupIds?: string[];
  coachNotes?: string;
  coachNotesUpdatedAt?: string;
  coachNotesUpdatedByLabel?: string;
};

type CoachRosterViewMember = {
  userId: string;
  displayName: string;
  homeCity: string;
  membershipRole: "owner" | "member";
  discipline: CoachDisciplineRole;
  weeklyMileageMiles: number;
  groupIds: string[];
  groupLabels: string[];
  coachNotes: string;
  coachNotesUpdatedAt?: string;
  coachNotesUpdatedByLabel?: string;
};

type CoachAttendanceMetadata = {
  markedAt?: string;
  markedByLabel?: string;
};

type PreviewCoachAssignmentPlan = {
  id: string;
  title: string;
  description: string;
  dueAt: string;
  type: CoachAssignment["type"];
  kind: CoachAssignment["kind"];
  targetLabels: string[];
  recipientCount: number;
  completedAthleteNames: string[];
  submissionSummaries: Array<{
    athleteId: string;
    athleteName: string;
    status: "assigned" | "in_progress" | "submitted" | "reviewed";
    submittedAt?: string;
    reviewedAt?: string;
    coachReviewNote?: string;
  }>;
  externalUrl?: string;
};

type PreviewCoachInvite = {
  id: string;
  athleteName: string;
  contact: string;
  groupLabels: string[];
  createdAt: string;
};

type RecruitingMemberPersonalDraft = {
  favoriteMovie: string;
  favoriteAthlete: string;
  personalNote: string;
};

type CoachAssignmentTargetSelection = {
  selectedAll: boolean;
  selectedGroupIds: string[];
  selectedMemberIds: string[];
};

type SocialComposerAttachment = {
  uri: string;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
};

type SocialCommentDraft = Record<string, string>;
type SocialCommentsByPost = Record<string, Array<{ id: string; authorName: string; body: string; createdAt: string }>>;

type SocialPostView = SocialPost & {
  previewMediaUri?: string;
  previewMediaName?: string;
  previewMediaType?: string;
  sourceType?: "social" | "strava";
  sourceLabel?: string;
  activitySportType?: NormalizedActivity["sportType"];
  activityDistanceLabel?: string;
  activityPaceLabel?: string;
  activityElevationLabel?: string;
  activityHeartRateLabel?: string;
  activityMovingTimeLabel?: string;
  activityElapsedTimeLabel?: string;
  activityVisibilityLabel?: string;
};

type InboxEntry = {
  id: string;
  title: string;
  detail: string;
  tab: AppTab;
  onOpen?: () => void;
};

const coachDisciplineRoleOrder: CoachDisciplineRole[] = [
  "mid_distance",
  "long_distance",
  "cross_country",
  "sprinter"
];

const defaultPreviewCoachGroups: PreviewCoachGroup[] = [
  { id: "women", name: "Women" },
  { id: "men", name: "Men" },
  { id: "pace-groups", name: "Pace Groups" },
  { id: "front-pack", name: "Front Pack", parentId: "pace-groups" },
  { id: "support-pack", name: "Support Pack", parentId: "pace-groups" }
];

function buildRuntimeRedirectUri(): string {
  const baseUri = Constants.linkingUri ?? "victorylap://";
  return baseUri.endsWith("/") ? `${baseUri}strava/callback` : `${baseUri}/strava/callback`;
}

function isStravaCallbackUrl(url: string): boolean {
  const parsedUrl = new URL(url);
  const normalizedPath = parsedUrl.pathname.replace(/^\/--\//, "").replace(/^\/+/, "");
  const normalizedHostPath = `${parsedUrl.host}${parsedUrl.pathname}`.replace(/^\/+/, "");

  return normalizedPath === "strava/callback" || normalizedHostPath === "strava/callback";
}

function formatCoachDisciplineRole(role: CoachDisciplineRole): string {
  return role.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatActivityDistance(distanceMeters: number): string {
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

function formatActivityPace(secondsPerKm: number): string {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) {
    return "No pace";
  }

  const roundedSeconds = Math.round(secondsPerKm);
  const minutes = Math.floor(roundedSeconds / 60);
  const seconds = roundedSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}

function formatDurationLabel(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "0m";
  }

  const roundedSeconds = Math.round(totalSeconds);
  const hours = Math.floor(roundedSeconds / 3600);
  const minutes = Math.floor((roundedSeconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

function getNestedRecordValue(record: Record<string, unknown>, path: string[]): unknown {
  let current: unknown = record;
  for (const key of path) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function extractStravaPreviewMediaUri(sourcePayload: Record<string, unknown>): string | undefined {
  const directCandidates = [
    getNestedRecordValue(sourcePayload, ["photos", "primary", "urls", "600"]),
    getNestedRecordValue(sourcePayload, ["photos", "primary", "urls", "1000"]),
    getNestedRecordValue(sourcePayload, ["photos", "primary", "url"]),
    getNestedRecordValue(sourcePayload, ["primary_photo", "urls", "600"]),
    getNestedRecordValue(sourcePayload, ["primary_photo", "url"])
  ];

  for (const candidate of directCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
  }

  return undefined;
}

function mapActivityVisibilityToSocialVisibility(visibility: NormalizedActivity["visibility"]): SocialPost["visibility"] {
  if (visibility === "public") {
    return "public";
  }
  if (visibility === "followers") {
    return "team";
  }
  return "coaches";
}

function formatActivityVisibilityLabel(visibility: NormalizedActivity["visibility"]): string {
  if (visibility === "followers") {
    return "Followers";
  }
  return visibility.charAt(0).toUpperCase() + visibility.slice(1);
}

function buildStravaSocialPost(activity: NormalizedActivity, authorName: string, teamName?: string): SocialPostView {
  const distanceLabel = formatActivityDistance(activity.distanceMeters);
  const paceLabel = formatActivityPace(activity.averagePaceSecondsPerKm);
  const elevationLabel = activity.elevationGainMeters > 0 ? `${Math.round(activity.elevationGainMeters)} m gain` : undefined;
  const heartRateLabel = activity.averageHeartRate ? `${Math.round(activity.averageHeartRate)} avg HR` : undefined;
  const movingTimeLabel = formatDurationLabel(activity.movingTimeSeconds);
  const elapsedTimeLabel = formatDurationLabel(activity.elapsedTimeSeconds);
  const visibilityLabel = formatActivityVisibilityLabel(activity.visibility);
  const parts = [distanceLabel, paceLabel];

  if (elevationLabel) {
    parts.push(elevationLabel);
  }

  if (heartRateLabel) {
    parts.push(heartRateLabel);
  }

  return {
    id: `strava-activity-${activity.id}`,
    authorId: activity.userId,
    authorName,
    teamName,
    content: activity.title || "Strava upload",
    highlightedResult: parts.join(" | "),
    tags: ["strava", activity.sportType.replaceAll("_", "-")],
    visibility: mapActivityVisibilityToSocialVisibility(activity.visibility),
    likeCount: 0,
    commentCount: 0,
    createdAt: activity.startedAt,
    previewMediaUri: extractStravaPreviewMediaUri(activity.sourcePayload),
    sourceType: "strava",
    sourceLabel: "Strava Activity",
    activitySportType: activity.sportType,
    activityDistanceLabel: distanceLabel,
    activityPaceLabel: paceLabel,
    activityElevationLabel: elevationLabel,
    activityHeartRateLabel: heartRateLabel,
    activityMovingTimeLabel: movingTimeLabel,
    activityElapsedTimeLabel: elapsedTimeLabel,
    activityVisibilityLabel: visibilityLabel
  };
}

function compareFeedItemsByCreatedAt(left: { createdAt: string }, right: { createdAt: string }): number {
  return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
}

function getNextCoachDisciplineRole(role?: CoachDisciplineRole): CoachDisciplineRole {
  if (!role) {
    return coachDisciplineRoleOrder[0];
  }

  const currentIndex = coachDisciplineRoleOrder.indexOf(role);
  return coachDisciplineRoleOrder[(currentIndex + 1) % coachDisciplineRoleOrder.length];
}

function getCoachAttendanceKey(eventId: string, userId: string): string {
  return `${eventId}:${userId}`;
}

function getNextCoachAttendanceStatus(
  current: CoachAttendanceStatus | undefined
): CoachAttendanceStatus | undefined {
  if (current === "confirmed") {
    return "absent";
  }

  if (current === "absent") {
    return "excused";
  }

  if (current === "excused") {
    return undefined;
  }

  return "confirmed";
}

function getGroupLabel(groupId: string | undefined, groups: PreviewCoachGroup[]): string | undefined {
  if (!groupId) {
    return undefined;
  }

  const path: string[] = [];
  let currentGroup = groups.find((group) => group.id === groupId);

  while (currentGroup) {
    const parentId = currentGroup.parentId;
    path.unshift(currentGroup.name);
    currentGroup = parentId ? groups.find((group) => group.id === parentId) : undefined;
  }

  return path.join(" / ");
}

function getDescendantGroupIds(groupId: string, groups: PreviewCoachGroup[]): string[] {
  const descendants = new Set<string>([groupId]);
  let changed = true;

  while (changed) {
    changed = false;
    groups.forEach((group) => {
      if (group.parentId && descendants.has(group.parentId) && !descendants.has(group.id)) {
        descendants.add(group.id);
        changed = true;
      }
    });
  }

  return [...descendants];
}

function getCoachAssignmentRecipients(
  rosterMembers: CoachRosterViewMember[],
  groups: PreviewCoachGroup[],
  selection: CoachAssignmentTargetSelection
): CoachRosterViewMember[] {
  if (selection.selectedAll) {
    return rosterMembers;
  }

  const selectedGroupDescendants = selection.selectedGroupIds.flatMap((groupId) => getDescendantGroupIds(groupId, groups));
  const selectedGroupSet = new Set(selectedGroupDescendants);
  const selectedMemberSet = new Set(selection.selectedMemberIds);

  return rosterMembers.filter(
    (member) =>
      selectedMemberSet.has(member.userId) || member.groupIds.some((groupId) => selectedGroupSet.has(groupId))
  );
}

function getCoachAssignmentTargetLabels(
  selection: CoachAssignmentTargetSelection,
  groups: PreviewCoachGroup[],
  rosterMembers: CoachRosterViewMember[]
): string[] {
  if (selection.selectedAll) {
    return ["Entire Team"];
  }

  const groupLabels = selection.selectedGroupIds
    .map((groupId) => getGroupLabel(groupId, groups))
    .filter((label): label is string => Boolean(label));
  const memberLabels = selection.selectedMemberIds
    .map((memberId) => rosterMembers.find((member) => member.userId === memberId)?.displayName)
    .filter((label): label is string => Boolean(label));

  return [...groupLabels, ...memberLabels];
}

export default function App(): React.JSX.Element {
  const [session, setSession] = useState<Session | null>(null);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [isExtrasMenuOpen, setIsExtrasMenuOpen] = useState(false);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [isSampleGuideOpen, setIsSampleGuideOpen] = useState(false);
  const [isDevOptionsOpen, setIsDevOptionsOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState<AppPresentationMode>(mobileConfig.defaultPresentationMode);
  const [previewDevSettings, setPreviewDevSettings] = useState<PreviewDevSettings>(defaultPreviewDevSettings);
  const [isChatComposerOpen, setIsChatComposerOpen] = useState(false);
  const [isSocialComposerOpen, setIsSocialComposerOpen] = useState(false);
  const [assignmentRouteSelection, setAssignmentRouteSelection] = useState<{
    athleteAssignmentId?: string | null;
    coachAssignmentId?: string | null;
    requestKey: number;
  } | null>(null);
  const [teamRouteSelection, setTeamRouteSelection] = useState<{
    coachAthleteId?: string | null;
    eventId?: string | null;
    clubMemberId?: string | null;
    requestKey: number;
  } | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [statusMessage, setStatusMessage] = useState("Loading athlete hub...");
  const [isSessionLoading, setIsSessionLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isClubSaving, setIsClubSaving] = useState(false);
  const [isEventSaving, setIsEventSaving] = useState(false);
  const [isAthleteModulesLoading, setIsAthleteModulesLoading] = useState(false);
  const [isTeamLoading, setIsTeamLoading] = useState(false);
  const [isSocialPosting, setIsSocialPosting] = useState(false);
  const [isCoachVerificationSaving, setIsCoachVerificationSaving] = useState(false);
  const [isAdminReviewLoading, setIsAdminReviewLoading] = useState(false);
  const [isAdminUsersLoading, setIsAdminUsersLoading] = useState(false);
  const [isAdminProgramMembersLoading, setIsAdminProgramMembersLoading] = useState(false);
  const [isAdminAuditExporting, setIsAdminAuditExporting] = useState(false);
  const [reviewingAdminUserId, setReviewingAdminUserId] = useState<string | null>(null);
  const [reviewingCoachUserId, setReviewingCoachUserId] = useState<string | null>(null);
  const [reviewingNilPartnerUserId, setReviewingNilPartnerUserId] = useState<string | null>(null);
  const [reviewingReportId, setReviewingReportId] = useState<string | null>(null);
  const [mergingProgramMemberCandidateId, setMergingProgramMemberCandidateId] = useState<string | null>(null);
  const [isPersonalBestSaving, setIsPersonalBestSaving] = useState(false);
  const [isRecruitingProgramSaving, setIsRecruitingProgramSaving] = useState(false);
  const [isConversationCreating, setIsConversationCreating] = useState(false);
  const [isDirectorySearching, setIsDirectorySearching] = useState(false);
  const [isChatSending, setIsChatSending] = useState(false);
  const [reviewingPersonalBestId, setReviewingPersonalBestId] = useState<string | null>(null);
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState<string | null>(null);
  const [isRecruitingProgramsLoading, setIsRecruitingProgramsLoading] = useState(false);
  const [dashboard, setDashboard] = useState<AthleteDashboard | null>(null);
  const [assignments, setAssignments] = useState<CoachAssignment[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [recruitingPrograms, setRecruitingPrograms] = useState<RecruitingProgram[]>([]);
  const [previewRecruitingProgramOverrides, setPreviewRecruitingProgramOverrides] = useState<
    Record<string, RecruitingProgram>
  >({});
  const [recruitingProgramsQuery, setRecruitingProgramsQuery] =
    useState<RecruitingProgramsQuery>(defaultRecruitingProgramsQuery);
  const [brandDealOpportunities, setBrandDealOpportunities] = useState<BrandDealOpportunity[]>([]);
  const [coachVerification, setCoachVerification] = useState<CoachVerification | null>(null);
  const [nilPartnerVerification, setNilPartnerVerification] = useState<NilPartnerVerification | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [adminAuditEntries, setAdminAuditEntries] = useState<AdminAuditEntry[]>([]);
  const [pendingCoachVerifications, setPendingCoachVerifications] = useState<PendingCoachVerificationReview[]>([]);
  const [pendingNilPartnerVerifications, setPendingNilPartnerVerifications] = useState<PendingNilPartnerVerificationReview[]>([]);
  const [personalBests, setPersonalBests] = useState<VerifiedPersonalBest[]>([]);
  const [pendingPersonalBestReviews, setPendingPersonalBestReviews] = useState<PendingPersonalBestReview[]>([]);
  const [organizerApplications, setOrganizerApplications] = useState<BrandDealApplicationReview[]>([]);
  const [contentReports, setContentReports] = useState<ContentReportSummary[]>([]);
  const [programMemberCandidates, setProgramMemberCandidates] = useState<ProgramMemberReconciliationCandidate[]>([]);
  const [myContentReports, setMyContentReports] = useState<ContentReportSummary[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversationSummary[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<UserDirectoryEntry[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageView[]>([]);
  const [sampleConversationMessages, setSampleConversationMessages] = useState<Record<string, ChatMessageView[]>>({});
  const [chatAttachmentDraft, setChatAttachmentDraft] = useState<AssignmentUploadDraft | undefined>();
  const [isChatAttachmentOptionsOpen, setIsChatAttachmentOptionsOpen] = useState(false);
  const [typingParticipantsByConversation, setTypingParticipantsByConversation] = useState<
    Record<string, Array<{ userId: string; userName: string }>>
  >({});
  const [accounts, setAccounts] = useState<Array<{ id: string; provider: string; providerAthleteId: string | null; syncStatus: string; expiresAt: string | null; lastSyncedAt: string | null }>>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [myClubs, setMyClubs] = useState<Club[]>([]);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [clubEvents, setClubEvents] = useState<Event[]>([]);
  const [clubMembers, setClubMembers] = useState<ClubMemberSummary[]>([]);
  const [coachGroups, setCoachGroups] = useState<PreviewCoachGroup[]>(defaultPreviewCoachGroups);
  const [coachMemberProfiles, setCoachMemberProfiles] = useState<Record<string, PreviewCoachMemberProfile>>({});
  const [coachWeeklyMileageByUserId, setCoachWeeklyMileageByUserId] = useState<Record<string, number>>({});
  const [coachRoleFilter, setCoachRoleFilter] = useState<CoachDisciplineRole | "all">("all");
  const [coachGroupFilter, setCoachGroupFilter] = useState<string>("all");
  const [coachGroupDraftName, setCoachGroupDraftName] = useState("");
  const [coachGroupDraftParentId, setCoachGroupDraftParentId] = useState<string | null>(null);
  const [coachAssignmentTitle, setCoachAssignmentTitle] = useState("");
  const [coachAssignmentDescription, setCoachAssignmentDescription] = useState("");
  const [coachAssignmentDueAt, setCoachAssignmentDueAt] = useState("");
  const [coachAssignmentType, setCoachAssignmentType] = useState<CoachAssignment["type"]>("easy_run");
  const [coachAssignmentKind, setCoachAssignmentKind] = useState<CoachAssignment["kind"]>("training");
  const [coachAssignmentExternalUrl, setCoachAssignmentExternalUrl] = useState("");
  const [isCoachAssignmentComposerOpen, setIsCoachAssignmentComposerOpen] = useState(false);
  const [coachPreviewAssignments, setCoachPreviewAssignments] = useState<PreviewCoachAssignmentPlan[]>([]);
  const [coachAssignmentTargetSelection, setCoachAssignmentTargetSelection] = useState<CoachAssignmentTargetSelection>({
    selectedAll: true,
    selectedGroupIds: [],
    selectedMemberIds: []
  });
  const [coachAssignmentExpandedSections, setCoachAssignmentExpandedSections] = useState<{
    groups: boolean;
    members: boolean;
  }>({
    groups: false,
    members: false
  });
  const athleteModulesRefreshCountRef = useRef(0);
  const teamRefreshCountRef = useRef(0);
  const [coachInviteName, setCoachInviteName] = useState("");
  const [coachInviteContact, setCoachInviteContact] = useState("");
  const [coachInviteGroupIds, setCoachInviteGroupIds] = useState<string[]>([]);
  const [coachPendingInvites, setCoachPendingInvites] = useState<PreviewCoachInvite[]>([]);
  const [coachAttendanceStatuses, setCoachAttendanceStatuses] = useState<Record<string, CoachAttendanceStatus>>({});
  const [coachAttendanceMetadata, setCoachAttendanceMetadata] = useState<Record<string, CoachAttendanceMetadata>>({});
  const [savingCoachNotesUserId, setSavingCoachNotesUserId] = useState<string | null>(null);
  const [teamCoachActionMode, setTeamCoachActionMode] = useState<
    "actions" | "group" | "event" | "assignment" | "assignmentTargets" | "invite" | null
  >(null);
  const [eventAttendees, setEventAttendees] = useState<Record<string, EventAttendeeSummary[]>>({});
  const [myRsvpEventIds, setMyRsvpEventIds] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [shareOnlineStatus, setShareOnlineStatus] = useState(false);
  const [weeklyMileageTarget, setWeeklyMileageTarget] = useState("");
  const [clubName, setClubName] = useState("");
  const [clubDescription, setClubDescription] = useState("");
  const [clubCity, setClubCity] = useState("");
  const [discoverySearch, setDiscoverySearch] = useState("");
  const [discoveryCity, setDiscoveryCity] = useState("");
  const [discoveryWeeklyMileage, setDiscoveryWeeklyMileage] = useState("");
  const [discoverySkillBand, setDiscoverySkillBand] = useState<ExperienceLevel | "all">("all");
  const [discoverySort, setDiscoverySort] = useState<"recommended" | "name">("recommended");
  const [eventTitle, setEventTitle] = useState("");
  const [eventScheduledAt, setEventScheduledAt] = useState("");
  const [eventDistanceKm, setEventDistanceKm] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState<Record<string, string>>({});
  const [assignmentUploadDrafts, setAssignmentUploadDrafts] = useState<Record<string, AssignmentUploadDraft | undefined>>({});
  const [assignmentUploadKinds, setAssignmentUploadKinds] = useState<Record<string, UploadKind>>({});
  const [socialContent, setSocialContent] = useState("");
  const [socialResult, setSocialResult] = useState("");
  const [socialTags, setSocialTags] = useState("");
  const [socialVisibility, setSocialVisibility] = useState<"team" | "public" | "coaches">("team");
  const [personalBestEventName, setPersonalBestEventName] = useState("");
  const [personalBestMark, setPersonalBestMark] = useState("");
  const [personalBestSeason, setPersonalBestSeason] = useState("");
  const [personalBestSourceNote, setPersonalBestSourceNote] = useState("");
  const [coachOrganizationName, setCoachOrganizationName] = useState("");
  const [coachVerificationLevel, setCoachVerificationLevel] = useState<"college" | "pro">("college");
  const [coachTitle, setCoachTitle] = useState("");
  const [coachVerificationNotes, setCoachVerificationNotes] = useState("");
  const [nilOrganizationName, setNilOrganizationName] = useState("");
  const [nilTitle, setNilTitle] = useState("");
  const [nilWebsite, setNilWebsite] = useState("");
  const [nilNotes, setNilNotes] = useState("");
  const [isNilPartnerVerificationSaving, setIsNilPartnerVerificationSaving] = useState(false);
  const [adminReviewKeyInput, setAdminReviewKeyInput] = useState("");
  const [adminReviewNotes, setAdminReviewNotes] = useState("");
  const [adminUserSearch, setAdminUserSearch] = useState("");
  const [adminAuditSearch, setAdminAuditSearch] = useState("");
  const [adminProgramMemberSearch, setAdminProgramMemberSearch] = useState("");
  const [adminAuditActionFilter, setAdminAuditActionFilter] = useState<AdminAuditAction | "all">("all");
  const [adminAuditTargetTypeFilter, setAdminAuditTargetTypeFilter] = useState<AdminAuditTargetType | "all">("all");
  const [adminAuditAccessModeFilter, setAdminAuditAccessModeFilter] = useState<AdminAuditAccessMode | "all">("all");
  const [dealPitches, setDealPitches] = useState<Record<string, string>>({});
  const [applyingDealId, setApplyingDealId] = useState<string | null>(null);
  const [adminBrandName, setAdminBrandName] = useState("");
  const [adminCampaignTitle, setAdminCampaignTitle] = useState("");
  const [adminDealSummary, setAdminDealSummary] = useState("");
  const [adminDealCompensation, setAdminDealCompensation] = useState("");
  const [adminDealDeliverables, setAdminDealDeliverables] = useState("");
  const [adminDealLocationType, setAdminDealLocationType] = useState("");
  const [adminDealSportFocus, setAdminDealSportFocus] = useState("");
  const [adminDealDeadline, setAdminDealDeadline] = useState("");
  const [adminVerifiedOrganization, setAdminVerifiedOrganization] = useState("");
  const [isAdminDealSaving, setIsAdminDealSaving] = useState(false);
  const [organizerBrandName, setOrganizerBrandName] = useState("");
  const [organizerCampaignTitle, setOrganizerCampaignTitle] = useState("");
  const [organizerDealSummary, setOrganizerDealSummary] = useState("");
  const [organizerDealCompensation, setOrganizerDealCompensation] = useState("");
  const [organizerDealDeliverables, setOrganizerDealDeliverables] = useState("");
  const [organizerDealLocationType, setOrganizerDealLocationType] = useState("");
  const [organizerDealSportFocus, setOrganizerDealSportFocus] = useState("");
  const [organizerDealAcceptedRoles, setOrganizerDealAcceptedRoles] = useState("");
  const [organizerDealComplianceNotes, setOrganizerDealComplianceNotes] = useState("");
  const [organizerDealTermsVersion, setOrganizerDealTermsVersion] = useState("");
  const [organizerDealDisclosureRequired, setOrganizerDealDisclosureRequired] = useState(true);
  const [organizerDealDeadline, setOrganizerDealDeadline] = useState("");
  const [isOrganizerDealSaving, setIsOrganizerDealSaving] = useState(false);
  const [reviewingApplicationId, setReviewingApplicationId] = useState<string | null>(null);
  const [respondingApplicationId, setRespondingApplicationId] = useState<string | null>(null);
  const [proofSubmittingApplicationId, setProofSubmittingApplicationId] = useState<string | null>(null);
  const [dealProofNotes, setDealProofNotes] = useState<Record<string, string>>({});
  const [reportDetails, setReportDetails] = useState("");
  const [reportingTargetId, setReportingTargetId] = useState<string | null>(null);
  const [editingRecruitingProgramId, setEditingRecruitingProgramId] = useState<string | null>(null);
  const [programSchoolName, setProgramSchoolName] = useState("");
  const [programLevel, setProgramLevel] = useState<"college" | "pro">("college");
  const [programDivision, setProgramDivision] = useState<RecruitingDivision>("ncaa_d1");
  const [programCity, setProgramCity] = useState("");
  const [programState, setProgramState] = useState("");
  const [programConference, setProgramConference] = useState("");
  const [programWebsite, setProgramWebsite] = useState("");
  const [programCoachContactName, setProgramCoachContactName] = useState("");
  const [programCoachContactEmail, setProgramCoachContactEmail] = useState("");
  const [programAdmissionsContactEmail, setProgramAdmissionsContactEmail] = useState("");
  const [programCrossCountryFocus, setProgramCrossCountryFocus] = useState("");
  const [programCultureNote, setProgramCultureNote] = useState("");
  const [programRosterSize, setProgramRosterSize] = useState("");
  const [programStandardsText, setProgramStandardsText] = useState("");
  const [reviewSubmittingProgramId, setReviewSubmittingProgramId] = useState<string | null>(null);
  const [claimingRecruitingProgramId, setClaimingRecruitingProgramId] = useState<string | null>(null);
  const [claimingProgramMemberId, setClaimingProgramMemberId] = useState<string | null>(null);
  const [savingProgramMemberId, setSavingProgramMemberId] = useState<string | null>(null);
  const [newConversationTitle, setNewConversationTitle] = useState("");
  const [newConversationType, setNewConversationType] = useState<"team" | "recruiting">("team");
  const [newConversationClubId, setNewConversationClubId] = useState<string | null>(null);
  const [directorySearch, setDirectorySearch] = useState("");
  const [selectedChatParticipantIds, setSelectedChatParticipantIds] = useState<string[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [socialAttachmentDraft, setSocialAttachmentDraft] = useState<SocialComposerAttachment | undefined>();
  const [localSocialPosts, setLocalSocialPosts] = useState<SocialPostView[]>([]);
  const [deletingSocialPostId, setDeletingSocialPostId] = useState<string | null>(null);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [repostedPostIds, setRepostedPostIds] = useState<string[]>([]);
  const [socialCommentsByPost, setSocialCommentsByPost] = useState<SocialCommentsByPost>({});
  const [socialCommentDrafts, setSocialCommentDrafts] = useState<SocialCommentDraft>({});
  const [expandedCommentPostIds, setExpandedCommentPostIds] = useState<string[]>([]);
  const [notificationMode, setNotificationMode] = useState<"unknown" | "expo_go_local" | "dev_build_push" | "unsupported">("unknown");
  const [notificationSummary, setNotificationSummary] = useState("Notifications not registered yet.");
  const [hasLoadedAdminQueues, setHasLoadedAdminQueues] = useState(false);
  const notificationSnapshotRef = useRef<{
    unreadChatCount: number;
    coachVerificationStatus?: AthleteDashboard["coachVerificationStatus"];
    pendingPersonalBestCount: number;
    pendingTeamReviewCount: number;
  } | null>(null);
  const adminQueueSnapshotRef = useRef<number | null>(null);
  const selectedConversationIdRef = useRef<string | null>(null);
  const activeUserIdRef = useRef<string | null>(null);
  const chatConversationsRef = useRef<ChatConversationSummary[]>([]);
  const chatMessagesRef = useRef<ChatMessageView[]>([]);
  const typingTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastTypingSentAtRef = useRef<Record<string, number>>({});
  const organizerApplicationsRef = useRef<BrandDealApplicationReview[]>([]);
  const myContentReportsRef = useRef<ContentReportSummary[]>([]);
  const adminAuditFilterRef = useRef<{
    search?: string;
    action?: AdminAuditAction;
    targetType?: AdminAuditTargetType;
    accessMode?: AdminAuditAccessMode;
    limit: number;
  }>({
    limit: 40
  });
  const userRealtimeSocketRef = useRef<WebSocket | null>(null);
  const adminRealtimeSocketRef = useRef<WebSocket | null>(null);
  const userRealtimeReconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminRealtimeReconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const athleteRealtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const teamRealtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminRealtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedClubIdRef = useRef<string | null>(null);

  const selectedClub = myClubs.find((club) => club.id === selectedClubId) ?? null;
  const isSelectedClubOwner = Boolean(activeUser && selectedClub && selectedClub.ownerId === activeUser.id);
  const runtimeConfig = createMobileRuntimeConfig(mobileConfig.appVariant, presentationMode);
  const previewOverridesEnabled = runtimeConfig.isPreviewPresentation;
  const sampleVariantEnabled = runtimeConfig.isSampleVariant;
  const polishedDemoVariant = runtimeConfig.isShowcasePresentation;
  const nilEnabled = runtimeConfig.isNilEnabled;
  const athleteViewEnabled = !previewOverridesEnabled || previewDevSettings.activeRole !== "admin";
  const coachViewEnabled = previewOverridesEnabled && previewDevSettings.activeRole === "coach";
  const nilPartnerViewEnabled = previewOverridesEnabled && previewDevSettings.activeRole === "organizer";
  const adminViewEnabled = previewOverridesEnabled && previewDevSettings.activeRole === "admin";
  const showOperationalPanels =
    !runtimeConfig.hidesOperationalChrome && (!previewOverridesEnabled || previewDevSettings.showOperationalPanels);
  const isAdminUser = Boolean(activeUser?.isAdmin);
  const showCoachSections = coachViewEnabled || Boolean(coachVerification);
  const showNilPartnerSections = nilPartnerViewEnabled || Boolean(nilPartnerVerification);
  const effectiveCoachVerification =
    coachViewEnabled && activeUser
      ? (coachVerification ?? {
          id: `preview-coach-${activeUser.id}`,
          userId: activeUser.id,
          organizationName: activeUser.homeCity ? `${activeUser.homeCity} Performance` : "Preview Track Club",
          level: "college",
          title: "Assistant Coach",
          status: "verified",
          notes: "Preview role overlay enabled from Dev Options."
        })
      : coachVerification;
  const effectiveNilPartnerVerification =
    nilPartnerViewEnabled && activeUser
      ? (nilPartnerVerification ?? {
          id: `preview-nil-${activeUser.id}`,
          userId: activeUser.id,
          organizationName: activeUser.homeCity ? `${activeUser.homeCity} Collective` : "Preview Sports Collective",
          title: "Brand Partnerships Lead",
          website: "https://preview.victorylap.app",
          status: "verified",
          notes: "Preview deal partner overlay enabled from Dev Options."
        })
      : nilPartnerVerification;
  const showCoachWorkspace = coachViewEnabled || effectiveCoachVerification?.status === "verified";
  const effectivePersonalBests = athleteViewEnabled ? personalBests : [];
  const effectiveMyContentReports = athleteViewEnabled ? myContentReports : [];
  const effectivePendingPersonalBestReviews = showCoachSections ? pendingPersonalBestReviews : [];
  const effectiveOrganizerApplications = showNilPartnerSections ? organizerApplications : [];
  const effectiveAdminUsers = adminUsers;
  const effectiveAdminAuditEntries = adminAuditEntries;
  const effectivePendingCoachVerifications = pendingCoachVerifications;
  const effectivePendingNilPartnerVerifications = pendingNilPartnerVerifications;
  const effectiveContentReports = contentReports;
  const effectiveHasAdminView = adminViewEnabled || isAdminUser || Boolean(adminReviewKeyInput.trim());
  const stravaProviderAccount =
    athleteViewEnabled ? accounts.find((account) => account.provider === "strava") : undefined;
  const coachGroupOptions = coachGroups.map((group) => ({
    id: group.id,
    name: group.name,
    label: getGroupLabel(group.id, coachGroups) ?? group.name
  }));
  const coachRosterMembers: CoachRosterViewMember[] = clubMembers.map((member, index) => {
    const profile = coachMemberProfiles[member.userId];
    const defaultRole = coachDisciplineRoleOrder[index % coachDisciplineRoleOrder.length];
    const discipline = profile?.discipline ?? defaultRole;
    const groupIds = profile?.groupIds ?? [];
    const fallbackWeeklyMileageMiles =
      discipline === "long_distance"
        ? 58 + index * 3
        : discipline === "cross_country"
          ? 46 + index * 2
          : discipline === "mid_distance"
            ? 34 + index * 2
            : 20 + index;
    const weeklyMileageMiles = coachWeeklyMileageByUserId[member.userId] ?? fallbackWeeklyMileageMiles;

    return {
      userId: member.userId,
      displayName: member.displayName,
      homeCity: member.homeCity,
      membershipRole: member.role,
      discipline,
      weeklyMileageMiles,
      groupIds,
      groupLabels: groupIds
        .map((groupId) => getGroupLabel(groupId, coachGroups))
        .filter((label): label is string => Boolean(label)),
      coachNotes: profile?.coachNotes ?? "",
      coachNotesUpdatedAt: profile?.coachNotesUpdatedAt,
      coachNotesUpdatedByLabel: profile?.coachNotesUpdatedByLabel
    };
  });
  const filteredCoachRosterMembers = coachRosterMembers.filter((member) => {
    if (coachRoleFilter !== "all" && member.discipline !== coachRoleFilter) {
      return false;
    }

    if (coachGroupFilter !== "all") {
      const matchingGroupIds = getDescendantGroupIds(coachGroupFilter, coachGroups);
      if (!member.groupIds.some((groupId) => matchingGroupIds.includes(groupId))) {
        return false;
      }
    }

    return true;
  });
  const selectedConversation = chatConversations.find((conversation) => conversation.id === selectedConversationId) ?? null;
  const typingParticipantNames =
    (selectedConversationId ? typingParticipantsByConversation[selectedConversationId] : undefined)?.map(
      (participant) => participant.userName
    ) ?? [];
  const nilApplicationChatUnreadCount = chatConversations
    .filter((conversation) => Boolean(conversation.nilApplicationId))
    .reduce((total, conversation) => total + conversation.unreadCount, 0);
  const organizerPendingApplicationCount = effectiveOrganizerApplications.filter(
    (application) => application.status === "submitted"
  ).length;
  const adminOpenReportCount = effectiveContentReports.filter((report) => report.status === "open").length;
  const dealsBadgeCount = nilApplicationChatUnreadCount + organizerPendingApplicationCount;
  const adminBadgeCount =
    effectivePendingCoachVerifications.length + effectivePendingNilPartnerVerifications.length + adminOpenReportCount;
  const useReleaseCopy = runtimeConfig.usesPolishedCopy;
  const stravaSocialPosts: SocialPostView[] = (dashboard?.recentActivities ?? []).map((activity) =>
    buildStravaSocialPost(activity, activeUser?.displayName ?? dashboard?.athlete.displayName ?? "You")
  );
  const effectiveSocialPosts: SocialPostView[] = [
    ...localSocialPosts,
    ...socialPosts.map((post) => ({
      ...post,
      sourceType: "social" as const,
      likeCount: post.likeCount + (likedPostIds.includes(post.id) ? 1 : 0),
      commentCount: post.commentCount + (socialCommentsByPost[post.id]?.length ?? 0)
    })),
    ...stravaSocialPosts
  ].sort(compareFeedItemsByCreatedAt);
  const coachNilOversight = coachRosterMembers.slice(0, Math.min(coachRosterMembers.length, brandDealOpportunities.length || 0)).map(
    (member, index) => {
      const opportunity = brandDealOpportunities[index % Math.max(brandDealOpportunities.length, 1)];
      return {
        athleteName: member.displayName,
        groupLabels: member.groupLabels,
        opportunityTitle: opportunity?.campaignTitle ?? "Pending NIL activity",
        brandName: opportunity?.brandName ?? "No partner assigned",
        involvementStatus: opportunity?.applicationStatus ?? (index % 2 === 0 ? "in_review" : "submitted")
      };
    }
  );
  const extrasMenuItems: Array<{
    id: AppTab;
    label: string;
    icon: "people" | "clipboard" | "school" | "shield-checkmark" | "construct" | "flash";
    badgeCount?: number;
  }> = [
    ...(!showCoachWorkspace
      ? [
          {
            id: "team" as AppTab,
            label: "Team Hub",
            icon: "people" as const
          },
          {
            id: "assignments" as AppTab,
            label: "Assignments",
            icon: "clipboard" as const,
            badgeCount: dashboard?.activeAssignments ?? 0
          }
        ]
      : [
          {
            id: "social" as AppTab,
            label: "Social",
            icon: "people" as const
          },
          {
            id: "recruiting" as AppTab,
            label: "Programs",
            icon: "school" as const
          }
        ]),
    ...(nilEnabled && !showCoachWorkspace
      ? [
          {
            id: "deals" as AppTab,
            label: "NIL",
            icon: "flash" as const,
            badgeCount: dealsBadgeCount
          }
        ]
      : []),
    ...(nilEnabled && showCoachWorkspace
      ? [
          {
            id: "deals" as AppTab,
            label: "NIL",
            icon: "flash" as const,
            badgeCount: dealsBadgeCount
          }
        ]
      : []),
    ...(effectiveHasAdminView
      ? [
          {
            id: "admin" as AppTab,
            label: "Admin",
            icon: "shield-checkmark" as const,
            badgeCount: adminBadgeCount
          }
        ]
      : []),
    ...(runtimeConfig.supportsDevTools
      ? [
          {
            id: "dev" as AppTab,
            label: "Dev Options",
            icon: "construct" as const
          }
        ]
      : [])
  ];

  const shellTitleMap: Record<AppTab, { title: string; subtitle: string }> = {
    dashboard: { title: "Dashboard", subtitle: useReleaseCopy ? "Your training day" : "Today's overview" },
    chat: { title: "Chat", subtitle: useReleaseCopy ? "Conversations" : "Messages and group threads" },
    social: { title: "Social", subtitle: useReleaseCopy ? "Latest posts" : "Results, updates, and team moments" },
    deals: { title: "NIL Deals", subtitle: useReleaseCopy ? "Open opportunities" : "Opportunities and applications" },
    profile: { title: "Profile", subtitle: useReleaseCopy ? "Account and settings" : "Account, settings, and verification" },
    team: { title: "Team Hub", subtitle: useReleaseCopy ? "Roster and events" : "Roster, events, and club activity" },
    assignments: { title: "Assignments", subtitle: useReleaseCopy ? "Today's work" : "Training and upload tasks" },
    recruiting: { title: "Programs", subtitle: useReleaseCopy ? "Next-level options" : "Programs, standards, reviews, and roster context" },
    admin: { title: "Admin", subtitle: useReleaseCopy ? "Operations" : "Review queues and moderation" },
    dev: { title: "Dev Options", subtitle: "Preview roles and local QA controls" }
  };
  const currentShellCopy =
    activeTab === "dashboard" && showCoachWorkspace && selectedClub
      ? {
          title: selectedClub.name,
          subtitle: sampleVariantEnabled ? "Sample team command" : polishedDemoVariant ? "Team command" : "Coach dashboard"
        }
      : activeTab === "team" && showCoachWorkspace && selectedClub
      ? {
          title: selectedClub.name,
          subtitle: sampleVariantEnabled ? "Sample roster and groups" : polishedDemoVariant ? "Roster and groups" : "Coach hub"
        }
      : sampleVariantEnabled
        ? {
            ...shellTitleMap[activeTab],
            subtitle: `Sample | ${shellTitleMap[activeTab].subtitle}`
          }
        : shellTitleMap[activeTab];
  const currentShellContextLabel =
    sampleVariantEnabled
      ? "Sample"
      : showCoachWorkspace
        ? "Coach"
        : "Athlete";
  const nextAssignedAssignment = [...assignments]
    .filter((assignment) => assignment.status === "assigned")
    .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())[0];
  const recentlyReviewedAssignment = [...assignments]
    .filter((assignment) => assignment.status === "reviewed")
    .sort((left, right) => new Date(right.dueAt).getTime() - new Date(left.dueAt).getTime())[0];
  const reviewedReportCount = effectiveMyContentReports.filter((report) => report.status === "reviewed").length;
  const athleteDashboardBadgeCount = Math.max(
    assignments.filter(
      (assignment) => assignment.status === "assigned" || assignment.status === "in_progress"
    ).length,
    0
  );
  const upcomingCoachEvent = [...clubEvents]
    .sort((left, right) => new Date(left.scheduledAt).getTime() - new Date(right.scheduledAt).getTime())[0];
  const coachAssignmentsNeedingFollowUp = coachPreviewAssignments
    .map((assignment) => ({
      ...assignment,
      pendingAthleteCount: assignment.submissionSummaries.filter(
        (submission) => submission.status === "assigned" || submission.status === "in_progress"
      ).length,
      reviewCount: assignment.submissionSummaries.filter((submission) => submission.status === "submitted").length
    }))
    .filter((assignment) => assignment.pendingAthleteCount > 0 || assignment.reviewCount > 0)
    .sort(
      (left, right) =>
        right.reviewCount - left.reviewCount || right.pendingAthleteCount - left.pendingAthleteCount
    );
  const coachAssignmentsBadgeCount = coachAssignmentsNeedingFollowUp.length;
  const recruitingBadgeCount = dashboard?.recruitingBookmarkCount ?? 0;
  const profileBadgeCount =
    reviewedReportCount + (effectivePendingPersonalBestReviews.length > 0 ? 1 : 0);
  const coachInboxEntries: InboxEntry[] = [
    ...(showCoachWorkspace && !selectedClub && myClubs.length > 1
      ? [
          {
            id: "coach-select-team",
            title: "Select active team",
            detail: `${myClubs.length} coach-managed teams are available. Choose one before acting on roster or assignments.`,
            tab: "team" as AppTab,
            onOpen: () => {
              setTeamRouteSelection({ requestKey: Date.now() });
              setActiveTab("team");
            }
          }
        ]
      : []),
    ...(showCoachWorkspace
      ? coachPendingInvites.slice(0, 3).map((invite) => ({
          id: `coach-invite-${invite.id}`,
          title: `Invite: ${invite.athleteName}`,
          detail: invite.groupLabels.length
            ? `${invite.contact} | ${invite.groupLabels.join(", ")}`
            : `${invite.contact} | no groups preassigned`,
          tab: "team" as AppTab,
          onOpen: () => {
            setTeamRouteSelection({ requestKey: Date.now() });
            setActiveTab("team");
          }
        }))
      : []),
    ...(showCoachWorkspace
      ? coachAssignmentsNeedingFollowUp.slice(0, 3).map((assignment) => ({
          id: `coach-assignment-${assignment.id}`,
          title: assignment.reviewCount ? `Review: ${assignment.title}` : `Follow up: ${assignment.title}`,
          detail: assignment.reviewCount
            ? `${assignment.reviewCount} athlete${assignment.reviewCount === 1 ? "" : "s"} awaiting coach review`
            : `${assignment.pendingAthleteCount} athlete${assignment.pendingAthleteCount === 1 ? "" : "s"} still pending`,
          tab: "assignments" as AppTab,
          onOpen: () => {
            setAssignmentRouteSelection({
              coachAssignmentId: assignment.id,
              requestKey: Date.now()
            });
            setActiveTab("assignments");
          }
        }))
      : []),
    ...(showCoachWorkspace && upcomingCoachEvent
      ? [
          {
            id: `coach-event-${upcomingCoachEvent.id}`,
            title: "Upcoming event",
            detail: `${upcomingCoachEvent.title} on ${new Date(upcomingCoachEvent.scheduledAt).toLocaleString()}`,
            tab: "team" as AppTab,
            onOpen: () => {
              setTeamRouteSelection({
                eventId: upcomingCoachEvent.id,
                requestKey: Date.now()
              });
              setActiveTab("team");
            }
          }
        ]
      : [])
  ];
  const inboxEntries: InboxEntry[] = [
    ...(dashboard?.unreadChatCount
      ? [
          {
            id: "chat-updates",
            title: "Unread chat",
            detail: `${dashboard.unreadChatCount} conversation update${dashboard.unreadChatCount === 1 ? "" : "s"} waiting`,
            tab: "chat" as AppTab,
            onOpen: () => {
              setActiveTab("chat");
            }
          }
        ]
      : []),
    ...(nextAssignedAssignment
      ? [
          {
            id: `assignment-${nextAssignedAssignment.id}`,
            title: "Next assignment",
            detail: `${nextAssignedAssignment.title} due ${new Date(nextAssignedAssignment.dueAt).toLocaleString()}`,
            tab: "assignments" as AppTab,
            onOpen: () => {
              setAssignmentRouteSelection({
                athleteAssignmentId: nextAssignedAssignment.id,
                requestKey: Date.now()
              });
              setActiveTab("assignments");
            }
          }
        ]
      : []),
    ...(showCoachWorkspace && coachPendingInvites.length
      ? [
          {
            id: "coach-invites",
            title: "Pending invites",
            detail: `${coachPendingInvites.length} athlete invite${coachPendingInvites.length === 1 ? "" : "s"} still need follow-up`,
            tab: "team" as AppTab,
            onOpen: () => {
              setTeamRouteSelection({ requestKey: Date.now() });
              setActiveTab("team");
            }
          }
        ]
      : []),
    ...(showCoachWorkspace && coachPreviewAssignments.length
      ? [
          {
            id: "coach-assignments",
            title: "Coach assignments",
            detail: `${coachPreviewAssignments.length} live assignment${coachPreviewAssignments.length === 1 ? "" : "s"} across your team`,
            tab: "assignments" as AppTab,
            onOpen: () => {
              setActiveTab("assignments");
            }
          }
        ]
      : []),
    ...(recentlyReviewedAssignment
      ? [
          {
            id: `assignment-reviewed-${recentlyReviewedAssignment.id}`,
            title: "Assignment reviewed",
            detail: `${recentlyReviewedAssignment.title} is marked reviewed by ${recentlyReviewedAssignment.coachName}`,
            tab: "assignments" as AppTab,
            onOpen: () => {
              setAssignmentRouteSelection({
                athleteAssignmentId: recentlyReviewedAssignment.id,
                requestKey: Date.now()
              });
              setActiveTab("assignments");
            }
          }
        ]
      : []),
    ...coachInboxEntries,
    ...(reviewedReportCount
      ? [
          {
            id: "reviewed-reports",
            title: "Safety updates",
            detail: `${reviewedReportCount} moderation report${reviewedReportCount === 1 ? "" : "s"} reviewed`,
            tab: "profile" as AppTab,
            onOpen: () => {
              setActiveTab("profile");
            }
          }
        ]
      : [])
  ];
  const inboxBadgeCount = inboxEntries.length;
  const sampleGuideEntries: Array<{ id: string; title: string; detail: string; tab: AppTab }> = [
    {
      id: "sample-dashboard",
      title: "Home",
      detail: "Start from the dashboard and reset the sample workspace whenever you want a clean pass.",
      tab: "dashboard"
    },
    {
      id: "sample-team",
      title: "Team Hub",
      detail: "Browse the built-in team, group structure, invites, and compact coach roster tools.",
      tab: "team"
    },
    {
      id: "sample-assignments",
      title: "Assignments",
      detail: "Test training and upload assignments, completions, and coach assignment targeting.",
      tab: "assignments"
    },
    {
      id: "sample-chat",
      title: "Chat",
      detail: "Open seeded conversations, send messages, and try the attachment flow.",
      tab: "chat"
    },
    {
      id: "sample-social",
      title: "Social",
      detail: "Create, like, comment, save, repost, and remove owned sample posts.",
      tab: "social"
    },
    {
      id: "sample-programs",
      title: "Programs",
      detail: "Review the card-based directory, fit view, roster tabs, and athlete reviews.",
      tab: "recruiting"
    },
    {
      id: "sample-nil",
      title: "NIL",
      detail: "Step through seeded opportunities, applications, and deal lifecycle states.",
      tab: "deals"
    },
    {
      id: "sample-admin",
      title: "Admin",
      detail: "Inspect verification queues, moderation reports, audits, and member reconciliation.",
      tab: "admin"
    }
  ];

  function hydrateSampleWorkspace(user: UserProfile): void {
    const sampleData = buildSampleSessionOverlay(user);

    setActiveUser((current) => (current && !current.isAdmin ? { ...current, isAdmin: true } : current));
    setDashboard(sampleData.dashboard);
    setAccounts(sampleData.accounts);
    setClubs(sampleData.clubs);
    setMyClubs(sampleData.myClubs);
    setSelectedClubId(sampleData.selectedClubId);
    setClubMembers(sampleData.clubMembers);
    setClubEvents(sampleData.clubEvents);
    setEventAttendees(sampleData.eventAttendees);
    setCoachAttendanceStatuses({});
    setCoachAttendanceMetadata({});
    setMyRsvpEventIds(sampleData.myRsvpEventIds);
    setAssignments(sampleData.assignments);
    setCoachGroups(defaultPreviewCoachGroups);
    setCoachWeeklyMileageByUserId({});
    setLocalSocialPosts(sampleData.localSocialPosts);
    setPreviewRecruitingProgramOverrides({});
    setRecruitingPrograms(sampleData.recruitingPrograms);
    setBrandDealOpportunities(sampleData.brandDealOpportunities);
    setCoachVerification(sampleData.coachVerification);
    setNilPartnerVerification(sampleData.nilPartnerVerification);
    setAdminUsers(sampleData.adminUsers);
    setAdminAuditEntries(sampleData.adminAuditEntries);
    setPendingCoachVerifications(sampleData.pendingCoachVerifications);
    setPendingNilPartnerVerifications(sampleData.pendingNilPartnerVerifications);
    setPersonalBests(sampleData.personalBests);
    setPendingPersonalBestReviews(sampleData.pendingPersonalBestReviews);
    setOrganizerApplications(sampleData.organizerApplications);
    setContentReports(sampleData.contentReports);
    setMyContentReports(sampleData.myContentReports);
    setProgramMemberCandidates(sampleData.programMemberCandidates);
    setChatConversations(sampleData.chat.conversations);
    setDirectoryUsers(sampleData.chat.directoryUsers);
    setSampleConversationMessages(sampleData.chat.messagesByConversation as Record<string, ChatMessageView[]>);
    setSelectedConversationId(null);
    setChatMessages([]);
    setSocialCommentsByPost({
      "local-social-owned-sample": [
        {
          id: "sample-comment-1",
          authorName: "Lauren Floris",
          body: "Exactly the kind of detail we want in team updates.",
          createdAt: new Date().toISOString()
        }
      ]
    });
    setSocialCommentDrafts({});
    setExpandedCommentPostIds([]);
    setLikedPostIds([]);
    setSavedPostIds([]);
    setRepostedPostIds([]);
    setStatusMessage("Sample workspace loaded.");
  }

  function appendSampleAdminAudit(entry: Omit<AdminAuditEntry, "id" | "createdAt" | "actorLabel">): void {
    setAdminAuditEntries((current) => [
      {
        id: `sample-audit-${Date.now()}`,
        actorLabel: activeUser?.displayName ?? "Sample Admin",
        createdAt: new Date().toISOString(),
        ...entry
      },
      ...current
    ]);
  }

  const headerAction: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    badgeCount?: number;
    onPress: () => void;
  } | null =
    activeTab === "dashboard"
      ? {
          icon: inboxBadgeCount ? "mail-unread-outline" : "mail-outline",
          label: "Open inbox",
          badgeCount: inboxBadgeCount,
          onPress: () => {
            setIsInboxOpen(true);
          }
        }
      : activeTab === "team" && showCoachWorkspace && selectedClub
      ? {
          icon: teamCoachActionMode ? "close" : "add",
          label: teamCoachActionMode ? "Close team actions" : "Open team actions",
          onPress: () => {
            setTeamCoachActionMode((current) => (current ? null : "actions"));
          }
        }
      : activeTab === "chat" && !selectedConversation
      ? {
          icon: isChatComposerOpen ? "close" : "add",
          label: isChatComposerOpen ? "Close new chat" : "Start new chat",
          onPress: () => {
            setIsChatComposerOpen((current) => !current);
          }
        }
      : activeTab === "assignments" && showCoachWorkspace
        ? {
            icon: isCoachAssignmentComposerOpen ? "close" : "add",
            label: isCoachAssignmentComposerOpen ? "Close assignment composer" : "Create assignment",
            onPress: () => {
              setIsCoachAssignmentComposerOpen((current) => !current);
            }
          }
      : activeTab === "social"
        ? {
            icon: isSocialComposerOpen ? "close" : "add",
            label: isSocialComposerOpen ? "Close new post" : "Create post",
            onPress: () => {
              setIsSocialComposerOpen((current) => !current);
            }
          }
        : null;
  function renderDevOptionsScreen(): React.JSX.Element {
    return (
      <DevOptionsScreen
        buildVariant={runtimeConfig.appVariant}
        defaultPresentationMode={runtimeConfig.defaultPresentationMode}
        presentationMode={presentationMode}
        activeRole={previewDevSettings.activeRole}
        showOperationalPanels={previewDevSettings.showOperationalPanels}
        onChangePresentationMode={setPresentationMode}
        onChangeRole={(role) => {
          setPreviewDevSettings((current) => ({ ...current, activeRole: role }));
        }}
        onToggleOperationalPanels={() => {
          setPreviewDevSettings((current) => ({ ...current, showOperationalPanels: !current.showOperationalPanels }));
        }}
        onReset={() => {
          setPresentationMode(runtimeConfig.defaultPresentationMode);
          setPreviewDevSettings(defaultPreviewDevSettings);
        }}
      />
    );
  }

  useEffect(() => {
    if (!clubMembers.length || (!sampleVariantEnabled && !previewOverridesEnabled)) {
      return;
    }

    setCoachMemberProfiles((current) => {
      let changed = false;
      const nextProfiles: Record<string, PreviewCoachMemberProfile> = {};

      clubMembers.forEach((member, index) => {
        const existingProfile = current[member.userId];
        if (existingProfile) {
          nextProfiles[member.userId] = existingProfile;
          return;
        }

        changed = true;
        nextProfiles[member.userId] = {
          discipline: coachDisciplineRoleOrder[index % coachDisciplineRoleOrder.length]
        };
      });

      const currentKeys = Object.keys(current);
      if (currentKeys.length !== Object.keys(nextProfiles).length) {
        changed = true;
      }

      return changed ? nextProfiles : current;
    });
  }, [clubMembers, previewOverridesEnabled, sampleVariantEnabled]);

  useEffect(() => {
    if (!sampleVariantEnabled || !activeUser) {
      return;
    }
    if (!dashboard || !myClubs.length || !recruitingPrograms.length || !localSocialPosts.length || !chatConversations.length) {
      hydrateSampleWorkspace(activeUser);
    }
  }, [
    activeUser,
    chatConversations.length,
    dashboard,
    localSocialPosts.length,
    myClubs.length,
    recruitingPrograms.length,
    sampleVariantEnabled
  ]);

  useEffect(() => {
    if (activeTab === "admin" && !effectiveHasAdminView) {
      setActiveTab("dashboard");
    }
  }, [activeTab, effectiveHasAdminView]);

  useEffect(() => {
    if (activeTab !== "team" || !showCoachWorkspace || !selectedClub) {
      setTeamCoachActionMode(null);
    }
  }, [activeTab, selectedClub, showCoachWorkspace]);

  useEffect(() => {
    if (activeTab !== "assignments" || !showCoachWorkspace) {
      setIsCoachAssignmentComposerOpen(false);
    }
  }, [activeTab, showCoachWorkspace]);

  useEffect(() => {
    if (!nilEnabled && activeTab === "deals") {
      setActiveTab(showCoachWorkspace ? "dashboard" : "recruiting");
    }
  }, [activeTab, nilEnabled, showCoachWorkspace]);

  const previousCoachWorkspaceRef = useRef(showCoachWorkspace);
  useEffect(() => {
    const previousCoachWorkspace = previousCoachWorkspaceRef.current;
    previousCoachWorkspaceRef.current = showCoachWorkspace;

    if (previousCoachWorkspace === showCoachWorkspace) {
      return;
    }

    setIsExtrasMenuOpen(false);
    setIsInboxOpen(false);
    setIsDevOptionsOpen(false);
    setIsChatComposerOpen(false);
    setIsSocialComposerOpen(false);

    if (showCoachWorkspace) {
      setActiveTab("team");
      return;
    }

    setActiveTab("dashboard");
  }, [showCoachWorkspace]);

  useEffect(() => {
    const primaryTabs: AppTab[] = showCoachWorkspace
      ? ["dashboard", "team", "assignments", "chat", "profile"]
      : ["dashboard", "chat", "social", "recruiting", "profile"];

    if (!primaryTabs.includes(activeTab) && activeTab !== "deals" && activeTab !== "admin" && activeTab !== "dev") {
      setActiveTab(showCoachWorkspace ? "team" : "dashboard");
    }
  }, [activeTab, showCoachWorkspace]);

  function resolveUploadKind(fileName: string, mimeType?: string): UploadKind {
    const normalizedMimeType = mimeType?.toLowerCase() ?? "";
    const normalizedName = fileName.toLowerCase();

    if (normalizedMimeType.startsWith("image/")) {
      return "image";
    }

    if (normalizedMimeType.startsWith("video/")) {
      return "video";
    }

    if (
      normalizedMimeType.includes("spreadsheet") ||
      normalizedMimeType.includes("csv") ||
      normalizedName.endsWith(".csv") ||
      normalizedName.endsWith(".xlsx") ||
      normalizedName.endsWith(".xls")
    ) {
      return "spreadsheet";
    }

    if (
      normalizedMimeType.includes("gpx") ||
      normalizedMimeType.includes("fit") ||
      normalizedMimeType.includes("tcx") ||
      normalizedName.endsWith(".gpx") ||
      normalizedName.endsWith(".fit") ||
      normalizedName.endsWith(".tcx")
    ) {
      return "gps";
    }

    return "document";
  }

  function setAssignmentUploadDraft(
    assignmentId: string,
    draft: AssignmentUploadDraft | undefined,
    nextKind?: UploadKind
  ): void {
    setAssignmentUploadDrafts((current) => ({
      ...current,
      [assignmentId]: draft
    }));

    if (nextKind) {
      setAssignmentUploadKinds((current) => ({
        ...current,
        [assignmentId]: nextKind
      }));
    }
  }

  function getAssignmentById(assignmentId: string): CoachAssignment | undefined {
    return assignments.find((assignment) => assignment.id === assignmentId);
  }

  function getAdminAuth(): { accessToken?: string; adminReviewKey?: string } | null {
    if (isAdminUser && session?.access_token) {
      return {
        accessToken: session.access_token
      };
    }

    if (adminReviewKeyInput.trim()) {
      return {
        adminReviewKey: adminReviewKeyInput.trim()
      };
    }

    return null;
  }

  function getAdminAuditQuery(): {
    search?: string;
    action?: AdminAuditAction;
    targetType?: AdminAuditTargetType;
    accessMode?: AdminAuditAccessMode;
    limit: number;
  } {
    return {
      search: adminAuditSearch.trim() || undefined,
      action: adminAuditActionFilter === "all" ? undefined : adminAuditActionFilter,
      targetType: adminAuditTargetTypeFilter === "all" ? undefined : adminAuditTargetTypeFilter,
      accessMode: adminAuditAccessModeFilter === "all" ? undefined : adminAuditAccessModeFilter,
      limit: 40
    };
  }

  useEffect(() => {
    adminAuditFilterRef.current = getAdminAuditQuery();
  }, [adminAuditAccessModeFilter, adminAuditActionFilter, adminAuditSearch, adminAuditTargetTypeFilter]);
  useEffect(() => {
    if (activeTab !== "chat" || !isChatComposerOpen || !session?.access_token) {
      return;
    }

    void searchDirectory(session.access_token, directorySearch);
  }, [activeTab, directorySearch, isChatComposerOpen, session?.access_token]);

  function buildDiscoveryQuery(overrides?: Partial<{ search: string; city: string; weeklyMileage: string; skillBand: ExperienceLevel | "all"; sort: "recommended" | "name" }>) {
    const nextSkillBand = overrides?.skillBand ?? discoverySkillBand;
    const nextMileage = overrides?.weeklyMileage ?? discoveryWeeklyMileage;
    return {
      search: (overrides?.search ?? discoverySearch).trim() || undefined,
      city: (overrides?.city ?? discoveryCity).trim() || undefined,
      skillBand: nextSkillBand === "all" ? undefined : nextSkillBand,
      weeklyMileage: nextMileage.trim() ? Number(nextMileage) : undefined,
      sort: overrides?.sort ?? discoverySort
    } as const;
  }

  function sortConversations(conversations: ChatConversationSummary[]): ChatConversationSummary[] {
    return [...conversations].sort(
      (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    );
  }

  function applyConversationCollection(
    nextConversations: ChatConversationSummary[] | ((current: ChatConversationSummary[]) => ChatConversationSummary[])
  ): void {
    setChatConversations((current) => {
      const resolved =
        typeof nextConversations === "function" ? nextConversations(current) : nextConversations;
      const sorted = sortConversations(resolved);
      chatConversationsRef.current = sorted;
      const unreadChatCount = sorted.reduce((total, conversation) => total + conversation.unreadCount, 0);
      setDashboard((dashboardState) =>
        dashboardState
          ? {
              ...dashboardState,
              unreadChatCount
            }
          : dashboardState
      );
      return sorted;
    });
  }

  function upsertConversation(conversation: ChatConversationSummary): void {
    applyConversationCollection((current) => [
      conversation,
      ...current.filter((existingConversation) => existingConversation.id !== conversation.id)
    ]);
  }

  function setConversationUnreadCount(conversationId: string, unreadCount: number): void {
    applyConversationCollection((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              unreadCount
            }
          : conversation
      )
    );
  }

  function updateConversationParticipantPresence(userId: string, isOnline: boolean): void {
    applyConversationCollection((current) =>
      current.map((conversation) => {
        if (!conversation.participants.some((participant) => participant.userId === userId)) {
          return conversation;
        }

        return {
          ...conversation,
          participants: conversation.participants.map((participant) =>
            participant.userId === userId && participant.onlineStatusVisible
              ? {
                  ...participant,
                  isOnline
                }
              : participant
          )
        };
      })
    );
  }

  function appendChatMessageIfMissing(message: ChatMessage): void {
    setChatMessages((current) => {
      if (current.some((existingMessage) => existingMessage.id === message.id)) {
        return current;
      }

      const nextMessages = [...current, message].sort(
        (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
      );
      chatMessagesRef.current = nextMessages;
      return nextMessages;
    });
  }

  function replaceOptimisticMessage(temporaryMessageId: string, message: ChatMessage): void {
    setChatMessages((current) => {
      const nextMessages = [
        ...current.filter(
          (existingMessage) => existingMessage.id !== temporaryMessageId && existingMessage.id !== message.id
        ),
        message
      ].sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
      chatMessagesRef.current = nextMessages;
      return nextMessages;
    });
  }

  function markOptimisticMessageFailed(temporaryMessageId: string): void {
    setChatMessages((current) => {
      const nextMessages = current.map((message) =>
        message.id === temporaryMessageId
          ? {
              ...message,
              deliveryStatus: "failed" as const
            }
          : message
      );
      chatMessagesRef.current = nextMessages;
      return nextMessages;
    });
  }

  function upsertTypingParticipant(conversationId: string, userId: string, userName: string): void {
    setTypingParticipantsByConversation((current) => {
      const existingParticipants = current[conversationId] ?? [];
      const nextParticipants = [
        { userId, userName },
        ...existingParticipants.filter((participant) => participant.userId !== userId)
      ];

      return {
        ...current,
        [conversationId]: nextParticipants
      };
    });

    if (typingTimeoutsRef.current[`${conversationId}:${userId}`]) {
      clearTimeout(typingTimeoutsRef.current[`${conversationId}:${userId}`]);
    }

    typingTimeoutsRef.current[`${conversationId}:${userId}`] = setTimeout(() => {
      setTypingParticipantsByConversation((current) => {
        const existingParticipants = current[conversationId] ?? [];
        const nextParticipants = existingParticipants.filter((participant) => participant.userId !== userId);

        if (!nextParticipants.length) {
          const { [conversationId]: _removed, ...rest } = current;
          return rest;
        }

        return {
          ...current,
          [conversationId]: nextParticipants
        };
      });
      delete typingTimeoutsRef.current[`${conversationId}:${userId}`];
    }, typingIndicatorDurationMs);
  }

  function sendTypingEvent(conversationId: string): void {
    const socket = userRealtimeSocketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    const now = Date.now();
    const lastSentAt = lastTypingSentAtRef.current[conversationId] ?? 0;

    if (now - lastSentAt < typingThrottleMs) {
      return;
    }

    const message: RealtimeClientMessage = {
      type: "typing",
      conversationId
    };

    socket.send(JSON.stringify(message));
    lastTypingSentAtRef.current[conversationId] = now;
  }

  function upsertNilOpportunity(opportunity: BrandDealOpportunity): void {
    setBrandDealOpportunities((current) => {
      const nextOpportunities = [
        opportunity,
        ...current.filter((existingOpportunity) => existingOpportunity.id !== opportunity.id)
      ].sort((left, right) => {
        if (left.status !== right.status) {
          return left.status === "open" ? -1 : 1;
        }

        const deadlineDelta =
          new Date(left.applicationDeadline).getTime() - new Date(right.applicationDeadline).getTime();
        if (deadlineDelta !== 0) {
          return deadlineDelta;
        }

        return left.brandName.localeCompare(right.brandName);
      });
      return nextOpportunities;
    });
  }

  function upsertOrganizerApplication(application: BrandDealApplicationReview): void {
    setOrganizerApplications((current) =>
      [
        application,
        ...current.filter((existingApplication) => existingApplication.id !== application.id)
      ].sort((left, right) => {
        const statusOrder = ["submitted", "in_review", "offered", "declined"];
        const leftStatusIndex = statusOrder.indexOf(left.status);
        const rightStatusIndex = statusOrder.indexOf(right.status);

        if (leftStatusIndex !== rightStatusIndex) {
          return leftStatusIndex - rightStatusIndex;
        }

        return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      })
    );
  }

  function upsertPendingCoachVerification(review: PendingCoachVerificationReview): void {
    setPendingCoachVerifications((current) =>
      [review, ...current.filter((existingReview) => existingReview.userId !== review.userId)].sort(
        (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
      )
    );
  }

  function removePendingCoachVerification(userId: string): void {
    setPendingCoachVerifications((current) => current.filter((review) => review.userId !== userId));
  }

  function upsertPendingNilPartnerVerification(review: PendingNilPartnerVerificationReview): void {
    setPendingNilPartnerVerifications((current) =>
      [review, ...current.filter((existingReview) => existingReview.userId !== review.userId)].sort(
        (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
      )
    );
  }

  function removePendingNilPartnerVerification(userId: string): void {
    setPendingNilPartnerVerifications((current) => current.filter((review) => review.userId !== userId));
  }

  function upsertAdminContentReport(report: ContentReportSummary): void {
    setContentReports((current) =>
      [report, ...current.filter((existingReport) => existingReport.id !== report.id)].sort((left, right) => {
        if (left.status !== right.status) {
          return left.status === "open" ? -1 : 1;
        }

        return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      })
    );
  }

  function doesAuditEntryMatchFilters(
    entry: AdminAuditEntry,
    filters: {
      search?: string;
      action?: AdminAuditAction;
      targetType?: AdminAuditTargetType;
      accessMode?: AdminAuditAccessMode;
    }
  ): boolean {
    if (filters.action && entry.action !== filters.action) {
      return false;
    }

    if (filters.targetType && entry.targetType !== filters.targetType) {
      return false;
    }

    if (filters.accessMode && entry.accessMode !== filters.accessMode) {
      return false;
    }

    if (filters.search) {
      const haystack = `${entry.actorLabel} ${entry.targetLabel} ${entry.details ?? ""}`.toLowerCase();
      if (!haystack.includes(filters.search.toLowerCase())) {
        return false;
      }
    }

    return true;
  }

  function upsertAdminAuditEntry(entry: AdminAuditEntry): void {
    const filters = adminAuditFilterRef.current;

    if (!doesAuditEntryMatchFilters(entry, filters)) {
      return;
    }

    setAdminAuditEntries((current) =>
      [entry, ...current.filter((existingEntry) => existingEntry.id !== entry.id)]
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
        .slice(0, filters.limit)
    );
  }

  function parseRecruitingStandards() {
    return programStandardsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [eventName, mark, category] = line.split("|").map((part) => part.trim());
        if (!eventName || !mark || !category) {
          throw new Error("Each standard must use Event|Mark|Category.");
        }

        if (category !== "target" && category !== "development" && category !== "walk_on") {
          throw new Error("Standard category must be target, development, or walk_on.");
        }

        return {
          eventName,
          mark,
          category
        } as const;
      });
  }

  function resetRecruitingProgramDraft(): void {
    setEditingRecruitingProgramId(null);
    setProgramSchoolName("");
    setProgramLevel("college");
    setProgramDivision("ncaa_d1");
    setProgramCity("");
    setProgramState("");
    setProgramConference("");
    setProgramWebsite("");
    setProgramCoachContactName("");
    setProgramCoachContactEmail("");
    setProgramAdmissionsContactEmail("");
    setProgramCrossCountryFocus("");
    setProgramCultureNote("");
    setProgramRosterSize("");
    setProgramStandardsText("");
  }

  function loadRecruitingProgramDraft(program: RecruitingProgram): void {
    setEditingRecruitingProgramId(program.id);
    setProgramSchoolName(program.schoolName);
    setProgramLevel(program.level);
    setProgramDivision(program.division);
    setProgramCity(program.city);
    setProgramState(program.state);
    setProgramConference(program.conference);
    setProgramWebsite(program.contacts.website ?? "");
    setProgramCoachContactName(program.contacts.coachName ?? "");
    setProgramCoachContactEmail(program.contacts.coachEmail ?? "");
    setProgramAdmissionsContactEmail(program.contacts.admissionsEmail ?? "");
    setProgramCrossCountryFocus(program.crossCountryFocus);
    setProgramCultureNote(program.cultureNote);
    setProgramRosterSize(String(program.rosterSize));
    setProgramStandardsText(
      program.standards
        .map((standard) => `${standard.eventName}|${standard.mark}|${standard.category}`)
        .join("\n")
    );
  }

  function upsertRecruitingProgram(program: RecruitingProgram): void {
    if (sampleVariantEnabled || previewOverridesEnabled) {
      setPreviewRecruitingProgramOverrides((current) => ({
        ...current,
        [program.id]: program
      }));
    }

    setRecruitingPrograms((current) =>
      [...current.filter((existingProgram) => existingProgram.id !== program.id), program].sort((left, right) =>
        left.schoolName.localeCompare(right.schoolName)
      )
    );
  }

  function mergeRecruitingProgramsWithPreviewOverrides(programs: RecruitingProgram[]): RecruitingProgram[] {
    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      return programs;
    }

    const overrideEntries = Object.entries(previewRecruitingProgramOverrides);
    if (!overrideEntries.length) {
      return programs;
    }

    const overrideMap = new Map(overrideEntries);
    const mergedPrograms = programs.map((program) => overrideMap.get(program.id) ?? program);
    const extraPrograms = overrideEntries
      .filter(([programId]) => !programs.some((program) => program.id === programId))
      .map(([, program]) => program);

    return [...mergedPrograms, ...extraPrograms].sort((left, right) => left.schoolName.localeCompare(right.schoolName));
  }

  function applyRecruitingProgramCollection(programs: RecruitingProgram[]): RecruitingProgram[] {
    const nextPrograms = mergeRecruitingProgramsWithPreviewOverrides(programs);
    setRecruitingPrograms(nextPrograms);
    return nextPrograms;
  }

  function buildPreviewProgramLinkedClub(
    program: RecruitingProgram,
    options?: { claimAsCoach?: boolean; clubRole?: "owner" | "member" }
  ): RecruitingProgram {
    if (!activeUser) {
      return program;
    }

    const linkedClubId = program.linkedClubId ?? `preview-program-club-${program.id}`;
    const linkedClubName = program.linkedClubName ?? program.schoolName;
    const existingClub = myClubs.find((club) => club.id === linkedClubId) ?? clubs.find((club) => club.id === linkedClubId);
    const existingMembership = clubMembers.find((member) => member.userId === activeUser.id);
    const nextActiveUserRole: "owner" | "member" =
      options?.claimAsCoach ? "owner" : existingMembership?.role ?? options?.clubRole ?? "member";
    const claimedProgram: RecruitingProgram = {
      ...program,
      editableByCoach: options?.claimAsCoach ? true : program.editableByCoach,
      claimableByCoach: false,
      linkedClubId,
      linkedClubName,
      verificationStatus: options?.claimAsCoach ? "verified" : program.verificationStatus,
      providedByCoachName: options?.claimAsCoach ? activeUser.displayName : program.providedByCoachName,
      providedByOrganization:
        options?.claimAsCoach ? effectiveCoachVerification?.organizationName ?? program.schoolName : program.providedByOrganization
    };

    const nextClub: Club = {
      id: linkedClubId,
      ownerId: nextActiveUserRole === "owner" ? activeUser.id : existingClub?.ownerId ?? activeUser.id,
      name: linkedClubName,
      description: existingClub?.description ?? `${program.crossCountryFocus} ${program.cultureNote}`.trim(),
      city: program.city,
      latitude: 0,
      longitude: 0,
      skillBand: "advanced",
      typicalPaceMinPerMile: [5.25, 9.5],
      weeklyMileageBand: [20, 90],
      visibility: "private",
      memberCount: Math.max(program.compareMetrics.currentMemberCount + 1, 1)
    };

    const generatedMembers: ClubMemberSummary[] = [
      {
        userId: activeUser.id,
        displayName: activeUser.displayName,
        homeCity: activeUser.homeCity,
        role: nextActiveUserRole,
        joinedAt: new Date().toISOString()
      },
      ...program.members
        .filter((member) => member.isCurrentMember)
        .map((member) => ({
          userId: member.claimedByUserId ?? `program-member-${member.id}`,
          displayName: member.displayName,
          homeCity: member.hometown ?? program.city,
          role: "member" as const,
          joinedAt: new Date().toISOString()
        }))
    ].filter(
      (member, index, members) => members.findIndex((candidate) => candidate.userId === member.userId) === index
    );

    const nextClubWithCount = {
      ...nextClub,
      memberCount: generatedMembers.length
    };

    setClubs((current) =>
      [...current.filter((club) => club.id !== nextClubWithCount.id), nextClubWithCount].sort((left, right) =>
        left.name.localeCompare(right.name)
      )
    );
    setMyClubs((current) => [nextClubWithCount, ...current.filter((club) => club.id !== nextClubWithCount.id)]);
    setSelectedClubId(nextClubWithCount.id);
    setNewConversationClubId(nextClubWithCount.id);
    setClubMembers(generatedMembers);
    setClubEvents([]);
    setEventAttendees({});
    setCoachAttendanceMetadata({});
    setMyRsvpEventIds([]);

    return claimedProgram;
  }

  async function loadRecruitingPrograms(
    accessToken: string,
    query: RecruitingProgramsQuery = recruitingProgramsQuery
  ): Promise<RecruitingProgram[]> {
    setIsRecruitingProgramsLoading(true);
    try {
      const response = await apiClient.getRecruitingPrograms(accessToken, query);
      return applyRecruitingProgramCollection(response.programs);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to refresh programs.");
      return [];
    } finally {
      setIsRecruitingProgramsLoading(false);
    }
  }

  async function loadClubs(overrides?: Partial<{ search: string; city: string; weeklyMileage: string; skillBand: ExperienceLevel | "all"; sort: "recommended" | "name" }>): Promise<Club[]> {
    try {
      const response = await apiClient.getClubs(buildDiscoveryQuery(overrides));
      setClubs(response.clubs);
      return response.clubs;
    } catch {
      setStatusMessage(`Backend unavailable at ${mobileConfig.apiBaseUrl}. Start the API and reload.`);
      return [];
    }
  }

  async function refreshTeamData(accessToken: string, preferredClubId?: string | null): Promise<void> {
    teamRefreshCountRef.current += 1;
    setIsTeamLoading(true);

    try {
      const requestedClubId = preferredClubId ?? selectedClubId;
      const previewLinkedProgram =
        (sampleVariantEnabled || previewOverridesEnabled) && requestedClubId
          ? recruitingPrograms.find((program) => program.linkedClubId === requestedClubId)
          : undefined;

      if (previewLinkedProgram) {
        const currentClub = myClubs.find((club) => club.id === previewLinkedProgram.linkedClubId);
        const activeUserMembership = clubMembers.find((member) => member.userId === activeUser?.id);
        buildPreviewProgramLinkedClub(previewLinkedProgram, {
          claimAsCoach: currentClub?.ownerId === activeUser?.id,
          clubRole: activeUserMembership?.role ?? "member"
        });
        return;
      }

      const myClubsResponse = await apiClient.getMyClubs(accessToken);
      setMyClubs(myClubsResponse.clubs);
      const nextClubId =
        (preferredClubId && myClubsResponse.clubs.some((club) => club.id === preferredClubId)
          ? preferredClubId
          : null) ??
        (selectedClubId && myClubsResponse.clubs.some((club) => club.id === selectedClubId) ? selectedClubId : null) ??
        myClubsResponse.clubs[0]?.id ??
        null;
      setSelectedClubId(nextClubId);
      setNewConversationClubId((currentClubId) =>
        currentClubId && myClubsResponse.clubs.some((club) => club.id === currentClubId) ? currentClubId : nextClubId
      );
      if (!nextClubId) {
        setClubEvents([]);
        setClubMembers([]);
        setEventAttendees({});
        setCoachAttendanceStatuses({});
        setCoachAttendanceMetadata({});
        setMyRsvpEventIds([]);
        if (!sampleVariantEnabled && !previewOverridesEnabled) {
          setCoachGroups([]);
          setCoachMemberProfiles({});
          setCoachWeeklyMileageByUserId({});
          setCoachPendingInvites([]);
          setCoachAttendanceStatuses({});
          setCoachAttendanceMetadata({});
          setCoachPreviewAssignments([]);
        }
        return;
      }
      const [eventsResponse, membersResponse, rsvpsResponse, coachWorkspaceResponse] = await Promise.all([
        apiClient.getClubEvents(nextClubId),
        apiClient.getClubMembers(nextClubId),
        apiClient.getMyRsvps(accessToken),
        !sampleVariantEnabled && !previewOverridesEnabled && showCoachWorkspace
          ? apiClient.getCoachWorkspace(accessToken, nextClubId).catch(() => null)
          : Promise.resolve(null)
      ]);
      setClubEvents(eventsResponse.events);
      setClubMembers(membersResponse.members);
      setMyRsvpEventIds(rsvpsResponse.eventIds);
      const workspace = !sampleVariantEnabled && !previewOverridesEnabled ? coachWorkspaceResponse?.workspace : null;
      const [attendeeEntries, attendanceEntries] = await Promise.all([
        Promise.all(
          eventsResponse.events.map(
            async (event) => [event.id, (await apiClient.getEventAttendees(event.id)).attendees] as const
          )
        ),
        workspace
          ? Promise.all(
              eventsResponse.events.map(
                async (event) => [event.id, (await apiClient.getEventAttendance(accessToken, event.id)).attendance] as const
              )
            )
          : Promise.resolve([] as Array<readonly [string, EventAttendanceStatusSummary[]]>)
      ]);
      setEventAttendees(Object.fromEntries(attendeeEntries));
      setCoachAttendanceStatuses(
        Object.fromEntries(
          attendanceEntries.flatMap(([eventId, attendance]) =>
            attendance.flatMap((entry) =>
              entry.status ? [[getCoachAttendanceKey(eventId, entry.userId), entry.status] as const] : []
            )
          )
        )
      );
      setCoachAttendanceMetadata(
        Object.fromEntries(
          attendanceEntries.flatMap(([eventId, attendance]) =>
            attendance.flatMap((entry) =>
              entry.status || entry.markedAt || entry.markedByLabel
                ? [[
                    getCoachAttendanceKey(eventId, entry.userId),
                    {
                      markedAt: entry.markedAt,
                      markedByLabel: entry.markedByLabel
                    }
                  ] as const]
                : []
            )
          )
        )
      );

      if (!sampleVariantEnabled && !previewOverridesEnabled) {
        if (workspace) {
          setCoachGroups(
            workspace.groups.map((group) => ({
              id: group.id,
              name: group.name,
              parentId: group.parentGroupId
            }))
          );
          setCoachMemberProfiles((current) =>
            Object.fromEntries(
              workspace.rosterMembers.map((member) => [
                member.userId,
                {
                  discipline: member.discipline,
                  groupIds: member.groupIds,
                  coachNotes: member.coachNotes ?? "",
                  coachNotesUpdatedAt: member.coachNotesUpdatedAt,
                  coachNotesUpdatedByLabel: member.coachNotesUpdatedByLabel
                }
              ])
            )
          );
          setCoachWeeklyMileageByUserId(
            Object.fromEntries(workspace.rosterMembers.map((member) => [member.userId, member.weeklyMileageMiles]))
          );
          setCoachPendingInvites(
            workspace.invites.map((invite) => ({
              id: invite.id,
              athleteName: invite.athleteName,
              contact: invite.contact,
              groupLabels: invite.groupLabels,
              createdAt: invite.createdAt
            }))
          );
          setCoachPreviewAssignments(workspace.assignments);
        } else {
          setCoachGroups([]);
          setCoachMemberProfiles({});
          setCoachWeeklyMileageByUserId({});
          setCoachPendingInvites([]);
          setCoachAttendanceStatuses({});
          setCoachAttendanceMetadata({});
          setCoachPreviewAssignments([]);
        }
      }
    } finally {
      teamRefreshCountRef.current = Math.max(teamRefreshCountRef.current - 1, 0);
      if (teamRefreshCountRef.current === 0) {
        setIsTeamLoading(false);
      }
    }
  }

  async function refreshChatState(
    accessToken: string,
    conversationsOverride?: ChatConversationSummary[],
    preferredConversationId?: string | null
  ): Promise<void> {
    const initialConversations =
      conversationsOverride ?? (await apiClient.getChatConversations(accessToken)).conversations;
    applyConversationCollection(initialConversations);

    const requestedConversationId = preferredConversationId ?? selectedConversationIdRef.current;
    const nextConversationId = initialConversations.some((conversation) => conversation.id === requestedConversationId)
      ? requestedConversationId ?? null
      : preferredConversationId
        ? initialConversations[0]?.id ?? null
        : null;

    setSelectedConversationId(nextConversationId);

    if (!nextConversationId) {
      setChatMessages([]);
      chatMessagesRef.current = [];
      return;
    }

    const messagesResponse = await apiClient.getChatMessages(accessToken, nextConversationId);
    setChatMessages(messagesResponse.messages);
    chatMessagesRef.current = messagesResponse.messages;
    const refreshedConversations = (await apiClient.getChatConversations(accessToken)).conversations;
    applyConversationCollection(refreshedConversations);
  }

  async function searchDirectory(accessToken: string, search?: string): Promise<void> {
    setIsDirectorySearching(true);
    try {
      const response = await apiClient.searchDirectoryUsers(accessToken, search);
      setDirectoryUsers(response.users);
    } finally {
      setIsDirectorySearching(false);
    }
  }

  async function refreshAthleteModules(accessToken: string): Promise<void> {
    athleteModulesRefreshCountRef.current += 1;
    setIsAthleteModulesLoading(true);

    try {
      const previousNilConversationUnreadMap = new Map(
        chatConversationsRef.current
          .filter((conversation) => Boolean(conversation.nilApplicationId))
          .map((conversation) => [conversation.id, conversation.unreadCount])
      );
      const previousResolvedReportCount = myContentReportsRef.current.filter((report) => report.status !== "open").length;
      const previousOrganizerPendingApplicationCount = organizerApplicationsRef.current.filter(
        (application) => application.status === "submitted"
      ).length;
      const [
        dashboardResponse,
        assignmentsResponse,
        socialResponse,
        recruitingResponse,
        brandDealsResponse,
        accountsResponse,
        verificationResponse,
        nilPartnerVerificationResponse,
        personalBestsResponse,
        chatConversationsResponse,
        myReportsResponse
      ] = await Promise.all([
        apiClient.getDashboard(accessToken),
        apiClient.getAssignments(accessToken),
        apiClient.getSocialPosts(accessToken),
        apiClient.getRecruitingPrograms(accessToken, recruitingProgramsQuery),
        apiClient.getBrandDealOpportunities(accessToken),
        apiClient.getAccounts(accessToken),
        apiClient.getCoachVerification(accessToken),
        apiClient.getNilPartnerVerification(accessToken),
        apiClient.getPersonalBests(accessToken),
        apiClient.getChatConversations(accessToken),
        apiClient.getMyContentReports(accessToken)
      ]);
      const verification = verificationResponse.verification ?? null;
      const nilVerification = nilPartnerVerificationResponse.verification ?? null;
      const pendingReviews =
        verification?.status === "verified"
          ? (await apiClient.getPendingPersonalBestReviews(accessToken)).pendingReviews
          : [];
      const nextOrganizerApplications =
        nilVerification?.status === "verified"
          ? (await apiClient.getBrandDealApplications(accessToken)).applications
          : [];
      setDashboard(dashboardResponse.dashboard);
      setAssignments(assignmentsResponse.assignments);
      setSocialPosts(socialResponse.posts);
      applyRecruitingProgramCollection(recruitingResponse.programs);
      setBrandDealOpportunities(brandDealsResponse.opportunities);
      setAccounts(accountsResponse.accounts);
      setCoachVerification(verification);
      setNilPartnerVerification(nilVerification);
      setOrganizerApplications(nextOrganizerApplications);
      setMyContentReports(myReportsResponse.reports);
      setPersonalBests(personalBestsResponse.personalBests);
      setPendingPersonalBestReviews(pendingReviews);
      setCoachOrganizationName(verification?.organizationName ?? "");
      setCoachVerificationLevel(verification?.level ?? "college");
      setCoachTitle(verification?.title ?? "");
      setCoachVerificationNotes(verification?.notes ?? "");
      setNilOrganizationName(nilVerification?.organizationName ?? "");
      setNilTitle(nilVerification?.title ?? "");
      setNilWebsite(nilVerification?.website ?? "");
      setNilNotes(nilVerification?.notes ?? "");
      setProgramLevel(verification?.level ?? "college");
      setProgramDivision(verification?.level === "pro" ? "pro" : "ncaa_d1");
      const nextSnapshot = {
        unreadChatCount: dashboardResponse.dashboard.unreadChatCount,
        coachVerificationStatus: dashboardResponse.dashboard.coachVerificationStatus,
        pendingPersonalBestCount: dashboardResponse.dashboard.pendingPersonalBestCount,
        pendingTeamReviewCount: dashboardResponse.dashboard.pendingTeamReviewCount
      };
      const nilConversationWithNewUnread = chatConversationsResponse.conversations.find(
        (conversation) =>
          conversation.nilApplicationId &&
          conversation.unreadCount > (previousNilConversationUnreadMap.get(conversation.id) ?? 0)
      );
      const nextResolvedReportCount = myReportsResponse.reports.filter((report) => report.status !== "open").length;
      const nextPendingOrganizerApplicationCount = nextOrganizerApplications.filter(
        (application) => application.status === "submitted"
      ).length;
      const previousSnapshot = notificationSnapshotRef.current;
      notificationSnapshotRef.current = nextSnapshot;

      if (notificationMode === "expo_go_local" && previousSnapshot) {
        if (nilConversationWithNewUnread) {
          await scheduleLocalNotificationAsync({
            title: "NIL application chat update",
            body: "A recruiting or brand thread has new unread messages.",
            data: {
              tab: "chat",
              conversationId: nilConversationWithNewUnread.id
            }
          });
        } else if (nextSnapshot.unreadChatCount > previousSnapshot.unreadChatCount) {
          await scheduleLocalNotificationAsync({
            title: "New chat activity",
            body: "You have unread conversation updates.",
            data: {
              tab: "chat"
            }
          });
        }

        if (
          nextSnapshot.coachVerificationStatus &&
          nextSnapshot.coachVerificationStatus !== previousSnapshot.coachVerificationStatus
        ) {
          await scheduleLocalNotificationAsync({
            title: "Coach verification update",
            body: `Status changed to ${nextSnapshot.coachVerificationStatus}.`,
            data: {
              tab: "profile"
            }
          });
        }

        if (nextSnapshot.pendingPersonalBestCount < previousSnapshot.pendingPersonalBestCount) {
          await scheduleLocalNotificationAsync({
            title: "Personal best reviewed",
            body: "One of your submitted marks was reviewed.",
            data: {
              tab: "profile"
            }
          });
        }

        if (nextPendingOrganizerApplicationCount > previousOrganizerPendingApplicationCount) {
          await scheduleLocalNotificationAsync({
            title: "New NIL application",
            body: "A new athlete application is waiting in your NIL workspace.",
            data: {
              tab: "deals"
            }
          });
        }

        if (nextResolvedReportCount > previousResolvedReportCount) {
          await scheduleLocalNotificationAsync({
            title: "Safety report updated",
            body: "Support reviewed one of your moderation reports.",
            data: {
              tab: "profile"
            }
          });
        }
      }
      await refreshChatState(accessToken, chatConversationsResponse.conversations);
    } finally {
      athleteModulesRefreshCountRef.current = Math.max(athleteModulesRefreshCountRef.current - 1, 0);
      if (athleteModulesRefreshCountRef.current === 0) {
        setIsAthleteModulesLoading(false);
      }
    }
  }

  async function refreshAdminModules(options?: { silent?: boolean }): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setAdminUsers([]);
      setAdminAuditEntries([]);
      setPendingCoachVerifications([]);
      setPendingNilPartnerVerifications([]);
      setContentReports([]);
      setProgramMemberCandidates([]);
      setHasLoadedAdminQueues(false);
      return;
    }

    if (!options?.silent) {
      setIsAdminReviewLoading(true);
      setIsAdminUsersLoading(true);
    }

    try {
      const [coachResponse, nilResponse, reportsResponse, usersResponse, auditResponse] = await Promise.all([
        apiClient.getPendingCoachVerifications(adminAuth),
        apiClient.getPendingNilPartnerVerifications(adminAuth),
        apiClient.getContentReports(adminAuth),
        apiClient.getAdminUsers(adminAuth, adminUserSearch),
        apiClient.getFilteredAdminAuditEntries(adminAuth, getAdminAuditQuery())
      ]);

      setAdminUsers(usersResponse.users);
      setAdminAuditEntries(auditResponse.entries);
      setPendingCoachVerifications(coachResponse.pendingVerifications);
      setPendingNilPartnerVerifications(nilResponse.pendingVerifications);
      setContentReports(reportsResponse.reports);
      setHasLoadedAdminQueues(true);

      if (!options?.silent) {
        setStatusMessage(
          `Admin workspace refreshed: ${coachResponse.pendingVerifications.length} coach, ${nilResponse.pendingVerifications.length} NIL, ${reportsResponse.reports.length} reports, ${usersResponse.users.length} users, ${auditResponse.entries.length} audit entries.`
        );
      }
    } catch (error) {
      setAdminUsers([]);
      setAdminAuditEntries([]);
      setPendingCoachVerifications([]);
      setPendingNilPartnerVerifications([]);
      setContentReports([]);
      setProgramMemberCandidates([]);
      setHasLoadedAdminQueues(false);

      if (!options?.silent) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to refresh admin queues.");
      }
    } finally {
      if (!options?.silent) {
        setIsAdminReviewLoading(false);
        setIsAdminUsersLoading(false);
      }
    }
  }

  function scheduleAthleteRealtimeRefresh(): void {
    if (!session?.access_token) {
      return;
    }

    if (athleteRealtimeRefreshTimeoutRef.current) {
      clearTimeout(athleteRealtimeRefreshTimeoutRef.current);
    }

    athleteRealtimeRefreshTimeoutRef.current = setTimeout(() => {
      void refreshAthleteModules(session.access_token).catch(() => {
        setStatusMessage("Realtime athlete sync failed. Falling back to manual refresh.");
      });
    }, 250);
  }

  function scheduleTeamRealtimeRefresh(): void {
    if (!session?.access_token) {
      return;
    }

    if (teamRealtimeRefreshTimeoutRef.current) {
      clearTimeout(teamRealtimeRefreshTimeoutRef.current);
    }

    teamRealtimeRefreshTimeoutRef.current = setTimeout(() => {
      void refreshTeamData(session.access_token, selectedClubIdRef.current).catch(() => {
        setStatusMessage("Realtime team sync failed. Falling back to manual refresh.");
      });
    }, 250);
  }

  function scheduleAdminRealtimeRefresh(): void {
    if (!getAdminAuth()) {
      return;
    }

    if (adminRealtimeRefreshTimeoutRef.current) {
      clearTimeout(adminRealtimeRefreshTimeoutRef.current);
    }

    adminRealtimeRefreshTimeoutRef.current = setTimeout(() => {
      void refreshAdminModules({ silent: true }).catch(() => {
        setStatusMessage("Realtime admin sync failed. Falling back to manual refresh.");
      });
    }, 250);
  }

  async function handleIncomingDeepLink(url: string): Promise<void> {
    if (!isStravaCallbackUrl(url)) return;

    const parsedUrl = new URL(url);
    const status = parsedUrl.searchParams.get("status");
    if (status === "success" && session?.access_token) {
      await refreshAthleteModules(session.access_token);
      await refreshTeamData(session.access_token, selectedClubId);
      const imported = parsedUrl.searchParams.get("imported");
      setStatusMessage(imported ? `Strava connected. Imported ${imported} activity record(s).` : "Strava connected.");
      return;
    }
    if (status === "error") {
      const message = parsedUrl.searchParams.get("message");
      setStatusMessage(message ?? "Strava callback failed.");
    }
  }

  useEffect(() => { void loadClubs(); }, []);
  useEffect(() => {
    if (!supabase) {
      setStatusMessage("Missing Expo Supabase env vars. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    Linking.getInitialURL().then((url) => { if (url) void handleIncomingDeepLink(url); });
    const subscription = Linking.addEventListener("url", ({ url }) => { void handleIncomingDeepLink(url); });
    return () => subscription.remove();
  }, [session, selectedClubId]);
  useEffect(() => {
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      const title = notification.request.content.title ?? "Notification";
      const body = notification.request.content.body ?? "You have a new update.";
      setStatusMessage(`${title}: ${body}`);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, string> | undefined;
      const tab = data?.tab;

      if (tab === "chat") {
        setActiveTab("chat");
        const conversationId = data?.conversationId;
        if (conversationId && session?.access_token) {
          void handleSelectConversation(conversationId);
        }
      } else if (tab === "profile") {
        setActiveTab("profile");
      } else if (tab === "deals") {
        setActiveTab(nilEnabled ? "deals" : "recruiting");
      } else if (tab === "admin") {
        setActiveTab("admin");
      } else if (tab === "recruiting") {
        setActiveTab("recruiting");
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [session]);
  useEffect(() => {
    setProgramDivision(programLevel === "pro" ? "pro" : (programDivision === "pro" ? "ncaa_d1" : programDivision));
  }, [programDivision, programLevel]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" || !session?.access_token) return;
      const refreshTasks = [
        refreshAthleteModules(session.access_token),
        refreshTeamData(session.access_token, selectedClubId)
      ];

      if (hasLoadedAdminQueues && getAdminAuth()) {
        refreshTasks.push(refreshAdminModules({ silent: true }));
      }

      void Promise.all(refreshTasks).catch(() => {
        setStatusMessage("Returned to the app, but refresh failed. Confirm the API is still running.");
      });
    });
    return () => subscription.remove();
  }, [
    adminAuditAccessModeFilter,
    adminAuditActionFilter,
    adminAuditSearch,
    adminAuditTargetTypeFilter,
    adminReviewKeyInput,
    hasLoadedAdminQueues,
    isAdminUser,
    selectedClubId,
    session
  ]);
  useEffect(() => {
    async function syncAuthenticatedUser(): Promise<void> {
      if (!session?.access_token) {
        setActiveUser(null);
        setDashboard(null);
        setAssignments([]);
        setSocialPosts([]);
        setRecruitingPrograms([]);
        setPreviewRecruitingProgramOverrides({});
        setBrandDealOpportunities([]);
        setCoachVerification(null);
        setNilPartnerVerification(null);
        setAdminUsers([]);
        setAdminAuditEntries([]);
        setPendingCoachVerifications([]);
        setPendingNilPartnerVerifications([]);
        setPersonalBests([]);
        setPendingPersonalBestReviews([]);
        setOrganizerApplications([]);
        setContentReports([]);
        setMyContentReports([]);
        setChatConversations([]);
        setDirectoryUsers([]);
        setSelectedConversationId(null);
        setChatMessages([]);
        setSampleConversationMessages({});
        setTypingParticipantsByConversation({});
        setAccounts([]);
        setDealPitches({});
        setReportDetails("");
        setReportingTargetId(null);
        setMyClubs([]);
        setClubEvents([]);
        setClubMembers([]);
        setEventAttendees({});
        setCoachAttendanceStatuses({});
        setCoachAttendanceMetadata({});
        setMyRsvpEventIds([]);
        setShareOnlineStatus(false);
        setRecruitingProgramsQuery(defaultRecruitingProgramsQuery);
        setActiveTab("dashboard");
        setPreviewDevSettings(defaultPreviewDevSettings);
        setHasLoadedAdminQueues(false);
        return;
      }
      setIsSessionLoading(true);
      try {
        const profileResponse = await apiClient.getProfile(session.access_token);
        const nextUser = profileResponse.user;
        const nextCity = discoveryCity || nextUser.homeCity;
        const nextMileage = discoveryWeeklyMileage || String(nextUser.weeklyMileageTarget);
        const nextSkillBand = discoverySkillBand === "all" ? nextUser.experienceLevel : discoverySkillBand;
        setActiveUser(nextUser);
        setDisplayName(nextUser.displayName);
        setHomeCity(nextUser.homeCity);
        setShareOnlineStatus(nextUser.shareOnlineStatus);
        setWeeklyMileageTarget(String(nextUser.weeklyMileageTarget));
        setDiscoveryCity(nextCity);
        setDiscoveryWeeklyMileage(nextMileage);
        setDiscoverySkillBand(nextSkillBand);
        await Promise.all([
          loadClubs({ city: nextCity, weeklyMileage: nextMileage, skillBand: nextSkillBand, sort: discoverySort }),
          refreshAthleteModules(session.access_token),
          refreshTeamData(session.access_token),
          searchDirectory(session.access_token)
        ]);
        setStatusMessage("Athlete hub loaded.");
      } catch (error) {
        const fallbackEmail = session.user.email ?? email.trim();
        const fallbackUser = {
          id: session.user.id,
          email: fallbackEmail,
          displayName: fallbackEmail.split("@")[0] || "athlete",
          homeCity: "Set your city",
          isAdmin: false,
          shareOnlineStatus: false,
          weeklyMileageTarget: 20,
          preferredPaceMinPerMile: [8, 10] as [number, number],
          experienceLevel: "beginner" as const,
          preferredDistancesKm: [5, 10]
        };
        setActiveUser(fallbackUser);
        setDisplayName(fallbackUser.displayName);
        setHomeCity(fallbackUser.homeCity);
        setShareOnlineStatus(false);
        setWeeklyMileageTarget(String(fallbackUser.weeklyMileageTarget));
        setCoachVerification(null);
        setNilPartnerVerification(null);
        setAdminUsers([]);
        setAdminAuditEntries([]);
        setPendingCoachVerifications([]);
        setPendingNilPartnerVerifications([]);
        setPersonalBests([]);
        setPendingPersonalBestReviews([]);
        setBrandDealOpportunities([]);
        setOrganizerApplications([]);
        setContentReports([]);
        setMyContentReports([]);
        setChatConversations([]);
        setDirectoryUsers([]);
        setSelectedConversationId(null);
        setChatMessages([]);
        setTypingParticipantsByConversation({});
        setDealPitches({});
        setReportDetails("");
        setReportingTargetId(null);
        setHasLoadedAdminQueues(false);
        setStatusMessage(error instanceof Error ? `Signed in, but backend profile sync failed: ${error.message}` : "Signed in, but backend profile sync failed.");
      } finally {
        setIsSessionLoading(false);
      }
    }
    void syncAuthenticatedUser();
  }, [session]);
  useEffect(() => {
    if (!session?.access_token) {
      return;
    }

    void loadRecruitingPrograms(session.access_token);
  }, [
    recruitingProgramsQuery.level,
    recruitingProgramsQuery.limit,
    recruitingProgramsQuery.savedOnly,
    recruitingProgramsQuery.search,
    recruitingProgramsQuery.sort,
    recruitingProgramsQuery.source,
    session?.access_token
  ]);
  useEffect(() => {
    async function registerNotificationsForSession(): Promise<void> {
      if (!session?.access_token) {
        setNotificationMode("unknown");
        setNotificationSummary("Notifications not registered yet.");
        notificationSnapshotRef.current = null;
        return;
      }

      try {
        const registration = await registerForNotificationsAsync();

        if (registration.mode === "dev_build_push") {
          await apiClient.registerPushDevice(session.access_token, {
            expoPushToken: registration.expoPushToken,
            platform: registration.platform,
            appMode: registration.mode
          });
          setNotificationMode("dev_build_push");
          setNotificationSummary("Remote push notifications are active for this development build.");
          return;
        }

        if (registration.mode === "expo_go_local") {
          setNotificationMode("expo_go_local");
          setNotificationSummary("Expo Go supports local notification previews here. Remote push requires a development build.");
          return;
        }

        setNotificationMode("unsupported");
        setNotificationSummary(registration.reason);
      } catch (error) {
        setNotificationMode("unsupported");
        setNotificationSummary(error instanceof Error ? error.message : "Notification registration failed.");
      }
    }

    void registerNotificationsForSession();
  }, [session]);
  useEffect(() => {
    if (isAdminUser || adminReviewKeyInput.trim()) {
      return;
    }

    setAdminUsers([]);
    setAdminAuditEntries([]);
    setPendingCoachVerifications([]);
    setPendingNilPartnerVerifications([]);
    setContentReports([]);
    setHasLoadedAdminQueues(false);
    adminQueueSnapshotRef.current = null;
  }, [adminReviewKeyInput, isAdminUser]);
  useEffect(() => {
    if (!hasLoadedAdminQueues) {
      adminQueueSnapshotRef.current = null;
      return;
    }

    const previousCount = adminQueueSnapshotRef.current;
    adminQueueSnapshotRef.current = adminBadgeCount;

    if (notificationMode === "expo_go_local" && previousCount !== null && adminBadgeCount > previousCount) {
      void scheduleLocalNotificationAsync({
        title: "Admin queue updated",
        body: "New verification or moderation work is waiting.",
        data: {
          tab: "admin"
        }
      });
    }
  }, [adminBadgeCount, hasLoadedAdminQueues, notificationMode]);
  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
  }, [selectedConversationId]);
  useEffect(() => {
    activeUserIdRef.current = activeUser?.id ?? null;
  }, [activeUser?.id]);
  useEffect(() => {
    selectedClubIdRef.current = selectedClubId;
  }, [selectedClubId]);
  useEffect(() => {
    chatConversationsRef.current = chatConversations;
  }, [chatConversations]);
  useEffect(() => {
    chatMessagesRef.current = chatMessages;
  }, [chatMessages]);
  useEffect(() => {
    organizerApplicationsRef.current = organizerApplications;
  }, [organizerApplications]);
  useEffect(() => {
    myContentReportsRef.current = myContentReports;
  }, [myContentReports]);
  useEffect(() => () => {
    for (const timeout of Object.values(typingTimeoutsRef.current)) {
      clearTimeout(timeout);
    }
  }, []);
  useEffect(() => {
    if (!session?.access_token) {
      if (userRealtimeReconnectTimeoutRef.current) {
        clearTimeout(userRealtimeReconnectTimeoutRef.current);
      }
      if (athleteRealtimeRefreshTimeoutRef.current) {
        clearTimeout(athleteRealtimeRefreshTimeoutRef.current);
      }
      if (teamRealtimeRefreshTimeoutRef.current) {
        clearTimeout(teamRealtimeRefreshTimeoutRef.current);
      }
      userRealtimeSocketRef.current?.close();
      userRealtimeSocketRef.current = null;
      return;
    }

    let isCancelled = false;

    const connect = () => {
      if (isCancelled) {
        return;
      }

      const socket = new WebSocket(
        createRealtimeUrl(mobileConfig.apiBaseUrl, "/realtime", {
          accessToken: session.access_token
        })
      );

      userRealtimeSocketRef.current = socket;

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as RealtimeMessage;

          if (message.type === "chat_conversation_upsert") {
            upsertConversation(message.conversation);

            if (
              selectedConversationIdRef.current === message.conversation.id &&
              message.conversation.latestMessage
            ) {
              appendChatMessageIfMissing(message.conversation.latestMessage);

              if (message.conversation.latestMessage.senderId !== activeUserIdRef.current) {
                setConversationUnreadCount(message.conversation.id, 0);
                void markConversationRead(message.conversation.id);
              }
            }

            return;
          }

          if (message.type === "chat_typing") {
            if (message.userId !== activeUserIdRef.current) {
              upsertTypingParticipant(message.conversationId, message.userId, message.userName);
            }
            return;
          }

          if (message.type === "chat_presence") {
            updateConversationParticipantPresence(message.userId, message.isOnline);
            return;
          }

          if (message.type === "nil_opportunity_upsert") {
            upsertNilOpportunity(message.opportunity);
            return;
          }

          if (message.type === "brand_deal_application_upsert") {
            upsertOrganizerApplication(message.application);
            return;
          }

          if (message.type === "invalidate") {
            const shouldRefreshAthlete = message.scopes.some((scope) => scope !== "admin" && scope !== "team");
            const shouldRefreshTeam =
              message.scopes.includes("team") || message.scopes.includes("assignments");

            if (shouldRefreshAthlete) {
              scheduleAthleteRealtimeRefresh();
            }

            if (shouldRefreshTeam) {
              scheduleTeamRealtimeRefresh();
            }
          }
        } catch {
          setStatusMessage("Received an invalid realtime payload from the API.");
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (userRealtimeSocketRef.current === socket) {
          userRealtimeSocketRef.current = null;
        }

        if (!isCancelled) {
          userRealtimeReconnectTimeoutRef.current = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      isCancelled = true;
      if (userRealtimeReconnectTimeoutRef.current) {
        clearTimeout(userRealtimeReconnectTimeoutRef.current);
      }
      if (athleteRealtimeRefreshTimeoutRef.current) {
        clearTimeout(athleteRealtimeRefreshTimeoutRef.current);
      }
      if (teamRealtimeRefreshTimeoutRef.current) {
        clearTimeout(teamRealtimeRefreshTimeoutRef.current);
      }
      userRealtimeSocketRef.current?.close();
      userRealtimeSocketRef.current = null;
    };
  }, [session?.access_token]);
  useEffect(() => {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      if (adminRealtimeReconnectTimeoutRef.current) {
        clearTimeout(adminRealtimeReconnectTimeoutRef.current);
      }
      if (adminRealtimeRefreshTimeoutRef.current) {
        clearTimeout(adminRealtimeRefreshTimeoutRef.current);
      }
      adminRealtimeSocketRef.current?.close();
      adminRealtimeSocketRef.current = null;
      return;
    }

    let isCancelled = false;
    void refreshAdminModules({ silent: true });

    const connect = () => {
      if (isCancelled) {
        return;
      }

      const socket = new WebSocket(
        createRealtimeUrl(mobileConfig.apiBaseUrl, "/admin/realtime", adminAuth)
      );

      adminRealtimeSocketRef.current = socket;

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as RealtimeMessage;

          if (message.type === "admin_pending_coach_verification_upsert") {
            upsertPendingCoachVerification(message.review);
            return;
          }

          if (message.type === "admin_pending_coach_verification_remove") {
            removePendingCoachVerification(message.userId);
            return;
          }

          if (message.type === "admin_pending_nil_partner_verification_upsert") {
            upsertPendingNilPartnerVerification(message.review);
            return;
          }

          if (message.type === "admin_pending_nil_partner_verification_remove") {
            removePendingNilPartnerVerification(message.userId);
            return;
          }

          if (message.type === "admin_content_report_upsert") {
            upsertAdminContentReport(message.report);
            return;
          }

          if (message.type === "admin_audit_entry_upsert") {
            upsertAdminAuditEntry(message.entry);
            return;
          }

          if (message.type === "invalidate" && message.scopes.includes("admin")) {
            scheduleAdminRealtimeRefresh();
          }
        } catch {
          setStatusMessage("Received an invalid admin realtime payload from the API.");
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (adminRealtimeSocketRef.current === socket) {
          adminRealtimeSocketRef.current = null;
        }

        if (!isCancelled) {
          adminRealtimeReconnectTimeoutRef.current = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      isCancelled = true;
      if (adminRealtimeReconnectTimeoutRef.current) {
        clearTimeout(adminRealtimeReconnectTimeoutRef.current);
      }
      if (adminRealtimeRefreshTimeoutRef.current) {
        clearTimeout(adminRealtimeRefreshTimeoutRef.current);
      }
      adminRealtimeSocketRef.current?.close();
      adminRealtimeSocketRef.current = null;
    };
  }, [adminReviewKeyInput, isAdminUser, session?.access_token]);

  async function handleSubmitAuth(): Promise<void> {
    if (!supabase) return;
    if (!email.trim() || !password.trim()) {
      setStatusMessage("Email and password are required.");
      return;
    }
    setIsAuthLoading(true);
    try {
      if (authMode === "signup") {
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        if (password !== confirmPassword) throw new Error("Passwords do not match.");
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setStatusMessage(data.session ? "Account created and signed in." : "Account created. Check your email, then sign in.");
        if (!data.session) setAuthMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setStatusMessage("Signed in.");
      }
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setIsAuthLoading(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatusMessage("Signed out.");
  }

  async function handleSaveProfile(): Promise<void> {
    if (!session?.access_token || !displayName.trim() || !homeCity.trim()) return;
    setIsProfileSaving(true);
    try {
      const response = await apiClient.upsertProfile(session.access_token, {
        displayName: displayName.trim(),
        homeCity: homeCity.trim(),
        shareOnlineStatus,
        weeklyMileageTarget: weeklyMileageTarget.trim() ? Number(weeklyMileageTarget) : undefined
      });
      setActiveUser(response.user);
      setDisplayName(response.user.displayName);
      setHomeCity(response.user.homeCity);
      setShareOnlineStatus(response.user.shareOnlineStatus);
      setWeeklyMileageTarget(String(response.user.weeklyMileageTarget));
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Profile saved.");
    } catch {
      setStatusMessage("Profile save failed.");
    } finally {
      setIsProfileSaving(false);
    }
  }

  async function handleConnectStrava(): Promise<void> {
    if (!session?.access_token) return;
    try {
      const redirectUri = buildRuntimeRedirectUri();
      const response = await apiClient.getStravaAuthorizationUrl(session.access_token, redirectUri);
      await Linking.openURL(response.authorizationUrl);
      setStatusMessage("Opened Strava in your browser. Return to the app after approval.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to open Strava authorization.");
    }
  }

  async function handleSyncStrava(): Promise<void> {
    if (!session?.access_token) return;
    setIsSyncing(true);
    try {
      const response = await apiClient.syncStrava(session.access_token);
      await refreshAthleteModules(session.access_token);
      setStatusMessage(`Synced ${response.imported} activity record(s) from Strava.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Strava sync failed.");
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleCreateOrUpdateClub(): Promise<void> {
    if (!session?.access_token || !clubName.trim() || !clubDescription.trim() || !clubCity.trim()) return;
    setIsClubSaving(true);
    try {
      if (selectedClubId && isSelectedClubOwner) {
        await apiClient.updateClub(session.access_token, selectedClubId, { name: clubName.trim(), description: clubDescription.trim(), city: clubCity.trim() });
        await refreshTeamData(session.access_token, selectedClubId);
        setStatusMessage("Team updated.");
      } else {
        const response = await apiClient.createClub(session.access_token, { name: clubName.trim(), description: clubDescription.trim(), city: clubCity.trim() });
        await refreshTeamData(session.access_token, response.club.id);
        setStatusMessage("Team created.");
      }
      setClubName("");
      setClubDescription("");
      setClubCity("");
      await loadClubs();
    } catch {
      setStatusMessage("Unable to save team.");
    } finally {
      setIsClubSaving(false);
    }
  }

  async function handleJoinClub(clubId: string): Promise<void> {
    if (!session?.access_token) return;
    try {
      await apiClient.joinClub(session.access_token, clubId);
      await refreshTeamData(session.access_token, clubId);
      setStatusMessage("Joined team.");
    } catch {
      setStatusMessage("Unable to join team.");
    }
  }

  async function handleLeaveOrDeleteClub(): Promise<void> {
    if (!session?.access_token || !selectedClubId) return;
    try {
      if (isSelectedClubOwner) {
        await apiClient.deleteClub(session.access_token, selectedClubId);
        setStatusMessage("Team deleted.");
      } else {
        await apiClient.leaveClub(session.access_token, selectedClubId);
        setStatusMessage("Left team.");
      }
      await refreshTeamData(session.access_token);
      await loadClubs();
    } catch {
      setStatusMessage("Unable to update team membership.");
    }
  }

  async function handleTransferOwnership(nextOwnerId: string): Promise<void> {
    if (!session?.access_token || !selectedClubId) return;
    try {
      await apiClient.transferClubOwnership(session.access_token, selectedClubId, nextOwnerId);
      await refreshTeamData(session.access_token, selectedClubId);
      setStatusMessage("Ownership transferred.");
    } catch {
      setStatusMessage("Ownership transfer failed.");
    }
  }

  async function handleRemoveMember(memberUserId: string): Promise<void> {
    if (!session?.access_token || !selectedClubId) return;
    try {
      await apiClient.removeClubMember(session.access_token, selectedClubId, memberUserId);
      await refreshTeamData(session.access_token, selectedClubId);
      setStatusMessage("Athlete removed.");
    } catch {
      setStatusMessage("Unable to remove athlete.");
    }
  }

  async function handleCreateEvent(): Promise<void> {
    if (!session?.access_token || !selectedClubId || !eventTitle.trim() || !eventScheduledAt.trim() || !eventDistanceKm.trim()) return;
    setIsEventSaving(true);
    try {
      await apiClient.createEvent(session.access_token, selectedClubId, { title: eventTitle.trim(), scheduledAt: eventScheduledAt.trim(), distanceKm: Number(eventDistanceKm) });
      setEventTitle("");
      setEventScheduledAt("");
      setEventDistanceKm("");
      await refreshTeamData(session.access_token, selectedClubId);
      setStatusMessage("Meet created.");
    } catch {
      setStatusMessage("Meet creation failed.");
    } finally {
      setIsEventSaving(false);
    }
  }

  async function handleToggleRsvp(eventId: string): Promise<void> {
    if (!session?.access_token || !selectedClubId) return;
    try {
      if (myRsvpEventIds.includes(eventId)) await apiClient.cancelRsvp(session.access_token, eventId);
      else await apiClient.rsvpToEvent(session.access_token, eventId);
      await refreshTeamData(session.access_token, selectedClubId);
      setStatusMessage("RSVP updated.");
    } catch {
      setStatusMessage("Unable to update RSVP.");
    }
  }

  async function handleDeleteEvent(eventId: string): Promise<void> {
    if (!session?.access_token || !selectedClubId) return;
    try {
      await apiClient.deleteEvent(session.access_token, eventId);
      await refreshTeamData(session.access_token, selectedClubId);
      setStatusMessage("Meet deleted.");
    } catch {
      setStatusMessage("Unable to delete meet.");
    }
  }

  async function handleResetDiscoveryFilters(): Promise<void> {
    const nextCity = activeUser?.homeCity ?? "";
    const nextMileage = activeUser ? String(activeUser.weeklyMileageTarget) : "";
    const nextSkillBand = activeUser?.experienceLevel ?? "all";
    setDiscoverySearch("");
    setDiscoveryCity(nextCity);
    setDiscoveryWeeklyMileage(nextMileage);
    setDiscoverySkillBand(nextSkillBand);
    setDiscoverySort("recommended");
    const nextClubs = await loadClubs({ search: "", city: nextCity, weeklyMileage: nextMileage, skillBand: nextSkillBand, sort: "recommended" });
    setStatusMessage(nextClubs.length ? `Reset filters. Showing ${nextClubs.length} team match(es).` : "Reset team filters.");
  }

  async function handleSubmitAssignment(assignmentId: string): Promise<void> {
    if (!session?.access_token) return;
    const assignment = getAssignmentById(assignmentId);
    if (!assignment) {
      setStatusMessage("Assignment not found.");
      return;
    }

    setSubmittingAssignmentId(assignmentId);
    try {
      const selectedUpload = assignmentUploadDrafts[assignmentId];
      if (sampleVariantEnabled) {
        const nextUpload =
          selectedUpload && activeUser
            ? {
                id: `sample-upload-${Date.now()}`,
                submissionId: `sample-submission-${assignmentId}`,
                athleteId: activeUser.id,
                fileName: selectedUpload.name,
                fileUrl: selectedUpload.uri,
                kind: assignmentUploadKinds[assignmentId] ?? defaultUploadKind,
                status: "uploaded" as const,
                mimeType: selectedUpload.mimeType,
                sizeBytes: selectedUpload.sizeBytes,
                uploadedAt: new Date().toISOString()
              }
            : undefined;

        setAssignments((current) =>
          current.map((currentAssignment) =>
            currentAssignment.id === assignmentId
              ? {
                  ...currentAssignment,
                  status: "submitted",
                  notes: assignmentNotes[assignmentId]?.trim() || currentAssignment.notes,
                  uploads: nextUpload ? [...currentAssignment.uploads, nextUpload] : currentAssignment.uploads
                }
              : currentAssignment
          )
        );
        setAssignmentUploadDraft(assignmentId, undefined);
        setStatusMessage("Sample assignment submitted.");
        return;
      }

      let uploads:
        | Array<{
            fileName: string;
            kind: UploadKind;
            mimeType?: string;
            sizeBytes?: number;
            storageBucket?: string;
            storageObjectPath?: string;
          }>
        | undefined;

      if (selectedUpload) {
        if (!supabase) {
          throw new Error("Supabase mobile client is not configured for direct uploads.");
        }

        const preparedUpload = await apiClient.prepareAssignmentUpload(session.access_token, assignmentId, {
          fileName: selectedUpload.name,
          kind: assignmentUploadKinds[assignmentId] ?? defaultUploadKind,
          mimeType: selectedUpload.mimeType,
          sizeBytes: selectedUpload.sizeBytes
        });
        const fileResponse = await fetch(selectedUpload.uri);
        const fileBody = await fileResponse.blob();
        const uploadResponse = await supabase.storage
          .from(preparedUpload.upload.bucket)
          .uploadToSignedUrl(preparedUpload.upload.objectPath, preparedUpload.upload.token, fileBody, {
            contentType: selectedUpload.mimeType
          });

        if (uploadResponse.error) {
          throw uploadResponse.error;
        }

        uploads = [
          {
            fileName: preparedUpload.upload.fileName,
            kind: preparedUpload.upload.kind,
            mimeType: preparedUpload.upload.mimeType,
            sizeBytes: preparedUpload.upload.sizeBytes,
            storageBucket: preparedUpload.upload.bucket,
            storageObjectPath: preparedUpload.upload.objectPath
          }
        ];
      }

      await apiClient.submitAssignment(session.access_token, assignmentId, {
        notes: assignmentNotes[assignmentId]?.trim() || assignment.notes || undefined,
        activityIds:
          assignment.kind === "training"
            ? assignment.linkedActivities.map((activity) => activity.id)
            : undefined,
        uploads
      });
      setAssignmentNotes((current) => ({ ...current, [assignmentId]: "" }));
      setAssignmentUploadDrafts((current) => ({ ...current, [assignmentId]: undefined }));
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Assignment update submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit assignment update.");
    } finally {
      setSubmittingAssignmentId(null);
    }
  }

  async function handlePickAssignmentDocument(assignmentId: string): Promise<void> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
        type: "*/*"
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      setAssignmentUploadDraft(
        assignmentId,
        {
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType ?? undefined,
          sizeBytes: asset.size ?? undefined
        },
        resolveUploadKind(asset.name, asset.mimeType ?? undefined)
      );
      setStatusMessage(`Selected ${asset.name} for assignment upload.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to select the assignment file.");
    }
  }

  async function handlePickAssignmentMedia(assignmentId: string): Promise<void> {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Media library permission is required to upload photos or videos.");
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: false,
        mediaTypes: ["images", "videos"],
        quality: 1
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      const fileName =
        asset.fileName ??
        `assignment-${assignmentId}.${asset.type === "video" ? "mp4" : "jpg"}`;
      const uploadKind: UploadKind = asset.type === "video" ? "video" : "image";

      setAssignmentUploadDraft(
        assignmentId,
        {
          uri: asset.uri,
          name: fileName,
          mimeType: asset.mimeType ?? (uploadKind === "video" ? "video/mp4" : "image/jpeg"),
          sizeBytes: asset.fileSize ?? undefined
        },
        uploadKind
      );
      setStatusMessage(`Selected ${fileName} from the camera roll.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to select media.");
    }
  }

  function handleClearAssignmentUpload(assignmentId: string): void {
    setAssignmentUploadDraft(assignmentId, undefined);
  }

  async function handlePickChatAttachmentDocument(): Promise<void> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
        type: "*/*"
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      setChatAttachmentDraft({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? undefined,
        sizeBytes: asset.size ?? undefined
      });
      setIsChatAttachmentOptionsOpen(false);
      setStatusMessage(`Selected ${asset.name} for chat.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to select a chat file.");
    }
  }

  async function handlePickChatAttachmentMedia(): Promise<void> {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Media library permission is required to send photos or videos.");
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: false,
        mediaTypes: ["images", "videos"],
        quality: 1
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      const uploadKind: UploadKind = asset.type === "video" ? "video" : "image";
      setChatAttachmentDraft({
        uri: asset.uri,
        name:
          asset.fileName ??
          `chat-${Date.now()}.${uploadKind === "video" ? "mp4" : "jpg"}`,
        mimeType: asset.mimeType ?? (uploadKind === "video" ? "video/mp4" : "image/jpeg"),
        sizeBytes: asset.fileSize ?? undefined
      });
      setIsChatAttachmentOptionsOpen(false);
      setStatusMessage("Selected media for chat.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to select chat media.");
    }
  }

  function handleClearChatAttachment(): void {
    setChatAttachmentDraft(undefined);
  }

  async function handlePickSocialAttachmentMedia(): Promise<void> {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Media library permission is required to add photos to a post.");
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: false,
        mediaTypes: ["images"],
        quality: 1
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      setSocialAttachmentDraft({
        uri: asset.uri,
        name: asset.fileName ?? `social-${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? "image/jpeg",
        sizeBytes: asset.fileSize ?? undefined
      });
      setStatusMessage("Selected a photo for the post.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to select a post photo.");
    }
  }

  async function updateAssignmentActivities(
    assignmentId: string,
    nextActivityIds: string[],
    successMessage: string
  ): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    const assignment = getAssignmentById(assignmentId);
    if (!assignment) {
      setStatusMessage("Assignment not found.");
      return;
    }

    setSubmittingAssignmentId(assignmentId);

    try {
      if (sampleVariantEnabled) {
        const allActivities = [...assignment.linkedActivities, ...assignment.availableActivities];
        const nextLinkedActivities = allActivities.filter((activity) => nextActivityIds.includes(activity.id));
        const nextAvailableActivities = allActivities.filter((activity) => !nextActivityIds.includes(activity.id));
        setAssignments((current) =>
          current.map((currentAssignment) =>
            currentAssignment.id === assignmentId
              ? {
                  ...currentAssignment,
                  linkedActivities: nextLinkedActivities,
                  availableActivities: nextAvailableActivities,
                  status: nextLinkedActivities.length ? "submitted" : currentAssignment.status
                }
              : currentAssignment
          )
        );
        setStatusMessage(successMessage);
        return;
      }

      const response = await apiClient.submitAssignment(session.access_token, assignmentId, {
        notes: assignmentNotes[assignmentId]?.trim() || assignment.notes || undefined,
        activityIds: nextActivityIds
      });
      setAssignments((current) =>
        current.map((currentAssignment) =>
          currentAssignment.id === assignmentId ? response.assignment : currentAssignment
        )
      );
      const dashboardResponse = await apiClient.getDashboard(session.access_token);
      setDashboard(dashboardResponse.dashboard);
      setStatusMessage(successMessage);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to update assignment activities.");
    } finally {
      setSubmittingAssignmentId(null);
    }
  }

  async function handleAddAssignmentActivity(assignmentId: string, activityId: string): Promise<void> {
    const assignment = getAssignmentById(assignmentId);
    if (!assignment) {
      return;
    }

    const nextActivityIds = Array.from(new Set([...assignment.linkedActivities.map((activity) => activity.id), activityId]));
    await updateAssignmentActivities(assignmentId, nextActivityIds, "Training assignment updated.");
  }

  async function handleRemoveAssignmentActivity(assignmentId: string, activityId: string): Promise<void> {
    const assignment = getAssignmentById(assignmentId);
    if (!assignment) {
      return;
    }

    const nextActivityIds = assignment.linkedActivities
      .map((activity) => activity.id)
      .filter((currentActivityId) => currentActivityId !== activityId);

    await updateAssignmentActivities(assignmentId, nextActivityIds, "Removed that activity from the assignment.");
  }

  async function handleCreateSocialPost(): Promise<void> {
    if (!session?.access_token || !socialContent.trim()) return;
    setIsSocialPosting(true);
    try {
      if (sampleVariantEnabled && activeUser) {
        setLocalSocialPosts((current) => [
          {
            id: `local-social-${Date.now()}`,
            authorId: activeUser.id,
            authorName: activeUser.displayName,
            teamName: selectedClub?.name,
            content: socialContent.trim(),
            highlightedResult: socialResult.trim() || undefined,
            tags: socialTags.split(",").map((tag) => tag.trim()).filter(Boolean),
            visibility: socialVisibility,
            likeCount: 0,
            commentCount: 0,
            createdAt: new Date().toISOString(),
            previewMediaUri: socialAttachmentDraft?.uri,
            previewMediaName: socialAttachmentDraft?.name,
            previewMediaType: socialAttachmentDraft?.mimeType
          },
          ...current
        ]);
        setSocialContent("");
        setSocialResult("");
        setSocialTags("");
        setSocialAttachmentDraft(undefined);
        setIsSocialComposerOpen(false);
        setStatusMessage("Sample post published.");
        return;
      }

      await apiClient.createSocialPost(session.access_token, { clubId: socialVisibility === "team" ? selectedClubId ?? undefined : undefined, content: socialContent.trim(), highlightedResult: socialResult.trim() || undefined, tags: socialTags.split(",").map((tag) => tag.trim()).filter(Boolean), visibility: socialVisibility });
      if (socialAttachmentDraft && activeUser) {
        setLocalSocialPosts((current) => [
          {
            id: `local-social-${Date.now()}`,
            authorId: activeUser.id,
            authorName: activeUser.displayName,
            teamName: selectedClub?.name,
            content: socialContent.trim(),
            highlightedResult: socialResult.trim() || undefined,
            tags: socialTags.split(",").map((tag) => tag.trim()).filter(Boolean),
            visibility: socialVisibility,
            likeCount: 0,
            commentCount: 0,
            createdAt: new Date().toISOString(),
            previewMediaUri: socialAttachmentDraft.uri,
            previewMediaName: socialAttachmentDraft.name,
            previewMediaType: socialAttachmentDraft.mimeType
          },
          ...current
        ]);
      }
      setSocialContent("");
      setSocialResult("");
      setSocialTags("");
      setSocialAttachmentDraft(undefined);
      setIsSocialComposerOpen(false);
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Post published.");
    } catch {
      setStatusMessage("Unable to publish post.");
    } finally {
      setIsSocialPosting(false);
    }
  }

  async function handleDeleteSocialPost(postId: string): Promise<void> {
    if (postId.startsWith("local-social-")) {
      setLocalSocialPosts((current) => current.filter((post) => post.id !== postId));
      setSocialCommentsByPost((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setSocialCommentDrafts((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setExpandedCommentPostIds((current) => current.filter((id) => id !== postId));
      setLikedPostIds((current) => current.filter((id) => id !== postId));
      setSavedPostIds((current) => current.filter((id) => id !== postId));
      setRepostedPostIds((current) => current.filter((id) => id !== postId));
      setStatusMessage("Post removed.");
      return;
    }

    if (!session?.access_token) {
      return;
    }

    setDeletingSocialPostId(postId);

    try {
      await apiClient.deleteSocialPost(session.access_token, postId);
      setSocialPosts((current) => current.filter((post) => post.id !== postId));
      setSocialCommentsByPost((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setSocialCommentDrafts((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setExpandedCommentPostIds((current) => current.filter((id) => id !== postId));
      setLikedPostIds((current) => current.filter((id) => id !== postId));
      setSavedPostIds((current) => current.filter((id) => id !== postId));
      setRepostedPostIds((current) => current.filter((id) => id !== postId));
      setStatusMessage("Post removed.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to remove post.");
    } finally {
      setDeletingSocialPostId(null);
    }
  }

  function handleTogglePostLike(postId: string): void {
    setLikedPostIds((current) => (current.includes(postId) ? current.filter((id) => id !== postId) : [...current, postId]));
  }

  function handleTogglePostSave(postId: string): void {
    setSavedPostIds((current) => (current.includes(postId) ? current.filter((id) => id !== postId) : [...current, postId]));
  }

  function handleTogglePostRepost(postId: string): void {
    setRepostedPostIds((current) => (current.includes(postId) ? current.filter((id) => id !== postId) : [...current, postId]));
  }

  function handleTogglePostComments(postId: string): void {
    setExpandedCommentPostIds((current) => (current.includes(postId) ? current.filter((id) => id !== postId) : [...current, postId]));
  }

  function handleAddPostComment(postId: string): void {
    const body = socialCommentDrafts[postId]?.trim();
    if (!body || !activeUser) {
      return;
    }

    setSocialCommentsByPost((current) => ({
      ...current,
      [postId]: [
        ...(current[postId] ?? []),
        {
          id: `comment-${postId}-${Date.now()}`,
          authorName: activeUser.displayName,
          body,
          createdAt: new Date().toISOString()
        }
      ]
    }));
    setSocialCommentDrafts((current) => ({
      ...current,
      [postId]: ""
    }));
    setExpandedCommentPostIds((current) => (current.includes(postId) ? current : [...current, postId]));
  }

  async function handleToggleRecruitingBookmark(programId: string): Promise<void> {
    if (!session?.access_token) return;
    try {
      if (sampleVariantEnabled) {
        setRecruitingPrograms((current) =>
          current.map((program) =>
            program.id === programId ? { ...program, isBookmarked: !program.isBookmarked } : program
          )
        );
        setStatusMessage("Recruiting list updated.");
        return;
      }

      await apiClient.toggleRecruitingBookmark(session.access_token, programId);
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Recruiting list updated.");
    } catch {
      setStatusMessage("Unable to update recruiting list.");
    }
  }

  async function handleCreatePersonalBest(): Promise<void> {
    if (!session?.access_token || !personalBestEventName.trim() || !personalBestMark.trim()) return;
    setIsPersonalBestSaving(true);
    try {
      await apiClient.createPersonalBest(session.access_token, {
        eventName: personalBestEventName.trim(),
        mark: personalBestMark.trim(),
        season: personalBestSeason.trim() || undefined,
        sourceNote: personalBestSourceNote.trim() || undefined
      });
      setPersonalBestEventName("");
      setPersonalBestMark("");
      setPersonalBestSeason("");
      setPersonalBestSourceNote("");
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Personal best submitted for verification.");
    } catch {
      setStatusMessage("Unable to submit personal best.");
    } finally {
      setIsPersonalBestSaving(false);
    }
  }

  async function handleRequestCoachVerification(): Promise<void> {
    if (!session?.access_token || !coachOrganizationName.trim() || !coachTitle.trim()) return;
    setIsCoachVerificationSaving(true);
    try {
      await apiClient.requestCoachVerification(session.access_token, {
        organizationName: coachOrganizationName.trim(),
        level: coachVerificationLevel,
        title: coachTitle.trim(),
        notes: coachVerificationNotes.trim() || undefined
      });
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Coach verification request submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit coach verification.");
    } finally {
      setIsCoachVerificationSaving(false);
    }
  }

  async function handleRequestNilPartnerVerification(): Promise<void> {
    if (!session?.access_token || !nilOrganizationName.trim() || !nilTitle.trim()) return;
    setIsNilPartnerVerificationSaving(true);
    try {
      await apiClient.requestNilPartnerVerification(session.access_token, {
        organizationName: nilOrganizationName.trim(),
        title: nilTitle.trim(),
        website: nilWebsite.trim() || undefined,
        notes: nilNotes.trim() || undefined
      });
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Deal partner verification request submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit deal partner verification.");
    } finally {
      setIsNilPartnerVerificationSaving(false);
    }
  }

  async function handleLoadPendingCoachVerifications(): Promise<void> {
    if (!getAdminAuth()) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (sampleVariantEnabled) {
      setStatusMessage(
        effectivePendingCoachVerifications.length
          ? `Loaded ${effectivePendingCoachVerifications.length} sample coach verification request${effectivePendingCoachVerifications.length === 1 ? "" : "s"}.`
          : "No sample coach verification requests."
      );
      return;
    }

    await refreshAdminModules();
  }

  async function handleLoadAdminUsers(): Promise<void> {
    if (!getAdminAuth()) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (sampleVariantEnabled) {
      setStatusMessage(
        effectiveAdminUsers.length
          ? `Loaded ${effectiveAdminUsers.length} sample admin user record${effectiveAdminUsers.length === 1 ? "" : "s"}.`
          : "No sample admin users."
      );
      return;
    }

    await refreshAdminModules();
  }

  async function handleLoadAdminAuditEntries(): Promise<void> {
    if (!getAdminAuth()) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (sampleVariantEnabled) {
      setStatusMessage(
        effectiveAdminAuditEntries.length
          ? `Loaded ${effectiveAdminAuditEntries.length} sample audit entr${effectiveAdminAuditEntries.length === 1 ? "y" : "ies"}.`
          : "No sample audit entries."
      );
      return;
    }

    await refreshAdminModules();
  }

  async function handleLoadProgramMemberCandidates(): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setIsAdminProgramMembersLoading(true);
    try {
      if (sampleVariantEnabled) {
        setStatusMessage(
          programMemberCandidates.length
            ? `Loaded ${programMemberCandidates.length} sample reconciliation candidate${programMemberCandidates.length === 1 ? "" : "s"}.`
            : "No sample reconciliation candidates."
        );
        return;
      }

      const response = await apiClient.getProgramMemberReconciliationCandidates(adminAuth, adminProgramMemberSearch);
      setProgramMemberCandidates(response.candidates);
      setStatusMessage(
        response.candidates.length
          ? `Loaded ${response.candidates.length} program member reconciliation candidates.`
          : "No program member reconciliation candidates found."
      );
    } catch (error) {
      setProgramMemberCandidates([]);
      setStatusMessage(error instanceof Error ? error.message : "Unable to load program member reconciliation candidates.");
    } finally {
      setIsAdminProgramMembersLoading(false);
    }
  }

  async function handleSetAdminUserStatus(userId: string, isAdmin: boolean): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setReviewingAdminUserId(userId);
    try {
      if (sampleVariantEnabled) {
        setAdminUsers((current) =>
          current.map((user) => (user.id === userId ? { ...user, isAdmin } : user))
        );
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: isAdmin ? "admin_role_granted" : "admin_role_removed",
          outcome: isAdmin ? "granted" : "removed",
          targetType: "user",
          targetId: userId,
          targetLabel: adminUsers.find((user) => user.id === userId)?.displayName ?? "Sample User",
          details: "Updated from sample workspace."
        });
        setStatusMessage(isAdmin ? "Admin access granted." : "Admin access removed.");
        return;
      }

      await apiClient.setAdminUserStatus(adminAuth, userId, { isAdmin });
      await refreshAdminModules({ silent: true });

      if (session?.access_token && activeUser?.id === userId) {
        const profileResponse = await apiClient.getProfile(session.access_token);
        setActiveUser(profileResponse.user);
      }

      setStatusMessage(isAdmin ? "Admin access granted." : "Admin access removed.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to update admin access.");
    } finally {
      setReviewingAdminUserId(null);
    }
  }

  async function handleExportAdminAuditEntries(): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setIsAdminAuditExporting(true);
    try {
      const csv = await apiClient.exportAdminAuditEntriesCsv(adminAuth, {
        ...getAdminAuditQuery(),
        limit: 100
      });
      await Share.share({
        title: "Victory Lap Admin Audit",
        message: csv
      });
      setStatusMessage("Admin audit CSV shared from the current filtered activity feed.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to export admin audit activity.");
    } finally {
      setIsAdminAuditExporting(false);
    }
  }

  async function handleMergeProgramMembers(
    targetMemberId: string,
    sourceMemberId: string,
    candidateId: string
  ): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setMergingProgramMemberCandidateId(candidateId);
    try {
      if (sampleVariantEnabled) {
        setProgramMemberCandidates((current) => current.filter((candidate) => candidate.id !== candidateId));
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: "program_member_reconciled",
          outcome: "merged",
          targetType: "program_member",
          targetId: targetMemberId,
          targetLabel: "Program member reconciliation",
          details: `Merged ${sourceMemberId} into ${targetMemberId} in sample mode.`
        });
        setStatusMessage("Program member profiles merged.");
        return;
      }

      await apiClient.mergeProgramMembers(adminAuth, {
        targetMemberId,
        sourceMemberId
      });
      setProgramMemberCandidates((current) =>
        current.filter((candidate) =>
          candidate.id !== candidateId &&
          candidate.leftMember.id !== sourceMemberId &&
          candidate.rightMember.id !== sourceMemberId
        )
      );
      await refreshAdminModules({ silent: true });
      if (adminProgramMemberSearch.trim() || programMemberCandidates.length) {
        const response = await apiClient.getProgramMemberReconciliationCandidates(adminAuth, adminProgramMemberSearch);
        setProgramMemberCandidates(response.candidates);
      }
      setStatusMessage("Program member profiles merged.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to merge program member profiles.");
    } finally {
      setMergingProgramMemberCandidateId(null);
    }
  }

  async function handleReviewCoachVerification(
    userId: string,
    status: "verified" | "rejected"
  ): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setReviewingCoachUserId(userId);
    try {
      if (sampleVariantEnabled) {
        setPendingCoachVerifications((current) => current.filter((item) => item.userId !== userId));
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: "coach_verification_reviewed",
          outcome: status,
          targetType: "coach_verification",
          targetId: userId,
          targetLabel: pendingCoachVerifications.find((item) => item.userId === userId)?.displayName ?? "Coach verification",
          details: adminReviewNotes.trim() || "Reviewed in sample mode."
        });
        setAdminReviewNotes("");
        setStatusMessage(`Coach verification ${status}.`);
        return;
      }

      await apiClient.reviewCoachVerification(adminAuth, userId, {
        status,
        notes: adminReviewNotes.trim() || undefined
      });
      setAdminReviewNotes("");
      await refreshAdminModules({ silent: true });
      if (session?.access_token) {
        await refreshAthleteModules(session.access_token);
      }
      setStatusMessage(`Coach verification ${status}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to review coach verification.");
    } finally {
      setReviewingCoachUserId(null);
    }
  }

  async function handleLoadPendingNilPartnerVerifications(): Promise<void> {
    if (!getAdminAuth()) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (sampleVariantEnabled) {
      setStatusMessage(
        effectivePendingNilPartnerVerifications.length
          ? `Loaded ${effectivePendingNilPartnerVerifications.length} sample deal partner request${effectivePendingNilPartnerVerifications.length === 1 ? "" : "s"}.`
          : "No sample deal partner requests."
      );
      return;
    }

    await refreshAdminModules();
  }

  async function handleReviewNilPartnerVerification(
    userId: string,
    status: "verified" | "rejected"
  ): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setReviewingNilPartnerUserId(userId);
    try {
      if (sampleVariantEnabled) {
        setPendingNilPartnerVerifications((current) => current.filter((item) => item.userId !== userId));
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: "nil_partner_verification_reviewed",
          outcome: status,
          targetType: "nil_partner_verification",
          targetId: userId,
          targetLabel:
            pendingNilPartnerVerifications.find((item) => item.userId === userId)?.organizationName ?? "Deal partner verification",
          details: adminReviewNotes.trim() || "Reviewed in sample mode."
        });
        setAdminReviewNotes("");
        setStatusMessage(`Deal partner verification ${status}.`);
        return;
      }

      await apiClient.reviewNilPartnerVerification(adminAuth, userId, {
        status,
        notes: adminReviewNotes.trim() || undefined
      });
      setAdminReviewNotes("");
      await refreshAdminModules({ silent: true });
      if (session?.access_token) {
        await refreshAthleteModules(session.access_token);
      }
      setStatusMessage(`Deal partner verification ${status}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to review deal partner verification.");
    } finally {
      setReviewingNilPartnerUserId(null);
    }
  }

  async function handleLoadContentReports(): Promise<void> {
    if (!getAdminAuth()) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (sampleVariantEnabled) {
      setStatusMessage(
        effectiveContentReports.length
          ? `Loaded ${effectiveContentReports.length} sample moderation report${effectiveContentReports.length === 1 ? "" : "s"}.`
          : "No sample moderation reports."
      );
      return;
    }

    await refreshAdminModules();
  }

  async function handleReviewContentReport(
    reportId: string,
    status: "reviewed" | "dismissed" | "actioned"
  ): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    setReviewingReportId(reportId);
    try {
      if (sampleVariantEnabled) {
        setContentReports((current) =>
          current.map((report) =>
            report.id === reportId
              ? { ...report, status, reviewedNotes: adminReviewNotes.trim() || report.reviewedNotes, updatedAt: new Date().toISOString() }
              : report
          )
        );
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: "content_report_reviewed",
          outcome: status,
          targetType: "content_report",
          targetId: reportId,
          targetLabel: contentReports.find((report) => report.id === reportId)?.targetSummary ?? "Content report",
          details: adminReviewNotes.trim() || "Reviewed in sample mode."
        });
        setAdminReviewNotes("");
        setStatusMessage(`Report marked ${status}.`);
        return;
      }

      await apiClient.reviewContentReport(adminAuth, reportId, {
        status,
        reviewedNotes: adminReviewNotes.trim() || undefined
      });
      await refreshAdminModules({ silent: true });
      if (session?.access_token) {
        await refreshAthleteModules(session.access_token);
      }
      setStatusMessage(`Report marked ${status}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to review moderation report.");
    } finally {
      setReviewingReportId(null);
    }
  }

  async function handleReviewPersonalBest(
    personalBestId: string,
    status: "verified" | "rejected"
  ): Promise<void> {
    if (!session?.access_token) return;
    setReviewingPersonalBestId(personalBestId);
    try {
      if (sampleVariantEnabled) {
        const reviewed = pendingPersonalBestReviews.find((item) => item.id === personalBestId);
        setPendingPersonalBestReviews((current) => current.filter((item) => item.id !== personalBestId));
        if (status === "verified" && reviewed) {
          setPersonalBests((current) => [
            {
              id: `sample-verified-pb-${Date.now()}`,
              userId: reviewed.athleteId,
              eventName: reviewed.eventName,
              mark: reviewed.mark,
              season: reviewed.season,
              status: "verified",
              verifiedByName: activeUser?.displayName ?? "Sample Coach",
              sourceNote: reviewed.sourceNote,
              updatedAt: new Date().toISOString()
            },
            ...current
          ]);
        }
        setStatusMessage(`Personal best ${status}.`);
        return;
      }

      await apiClient.verifyPersonalBest(session.access_token, personalBestId, { status });
      await refreshAthleteModules(session.access_token);
      setStatusMessage(`Personal best ${status}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to review personal best.");
    } finally {
      setReviewingPersonalBestId(null);
    }
  }

  async function handleApplyToBrandDeal(opportunityId: string): Promise<void> {
    if (!session?.access_token) return;

    const pitch = dealPitches[opportunityId]?.trim();
    if (!pitch) {
      setStatusMessage("Add a short application pitch before applying.");
      return;
    }

    setApplyingDealId(opportunityId);
    try {
      if (sampleVariantEnabled) {
        setBrandDealOpportunities((current) =>
          current.map((opportunity) =>
            opportunity.id === opportunityId
              ? {
                  ...opportunity,
                  applicationId: `sample-application-${Date.now()}`,
                  applicationStatus: "submitted",
                  applicationComplianceStatus: "pending"
                }
              : opportunity
          )
        );
        setDealPitches((current) => ({ ...current, [opportunityId]: "" }));
        setStatusMessage("NIL application submitted.");
        return;
      }

      await apiClient.applyToBrandDeal(session.access_token, opportunityId, { pitch });
      setDealPitches((current) => ({
        ...current,
        [opportunityId]: ""
      }));
      await refreshAthleteModules(session.access_token);
      setStatusMessage("NIL application submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit NIL application.");
    } finally {
      setApplyingDealId(null);
    }
  }

  async function handleOpenNilApplicationConversation(applicationId: string): Promise<void> {
    if (!session?.access_token) return;

    try {
      const response = await apiClient.getOrCreateNilApplicationConversation(session.access_token, applicationId);
      await refreshChatState(session.access_token, undefined, response.conversation.id);
      setActiveTab("chat");
      setStatusMessage("NIL application conversation opened.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to open NIL conversation.");
    }
  }

  async function handleCreateOrganizerBrandDeal(): Promise<void> {
    if (
      !session?.access_token ||
      !organizerBrandName.trim() ||
      !organizerCampaignTitle.trim() ||
      !organizerDealSummary.trim() ||
      !organizerDealCompensation.trim() ||
      !organizerDealDeliverables.trim() ||
      !organizerDealLocationType.trim() ||
      !organizerDealSportFocus.trim() ||
      !organizerDealAcceptedRoles.trim() ||
      !organizerDealDeadline.trim()
    ) {
      setStatusMessage("Complete all deal fields before publishing.");
      return;
    }

    setIsOrganizerDealSaving(true);
    try {
      if (sampleVariantEnabled) {
        setBrandDealOpportunities((current) => [
          {
            id: `sample-deal-${Date.now()}`,
            brandName: organizerBrandName.trim(),
            campaignTitle: organizerCampaignTitle.trim(),
            summary: organizerDealSummary.trim(),
            compensation: organizerDealCompensation.trim(),
            deliverables: organizerDealDeliverables.trim(),
            locationType: organizerDealLocationType.trim(),
            sportFocus: organizerDealSportFocus.trim(),
            acceptedRoles: organizerDealAcceptedRoles.split(",").map((role) => role.trim()).filter(Boolean),
            applicationDeadline: organizerDealDeadline.trim(),
            status: "open",
            complianceStatus: "pending",
            complianceNotes: organizerDealComplianceNotes.trim() || undefined,
            disclosureRequired: organizerDealDisclosureRequired,
            termsVersion: organizerDealTermsVersion.trim() || undefined,
            flagged: false,
            verifiedOrganization: effectiveNilPartnerVerification?.organizationName ?? organizerBrandName.trim()
          },
          ...current
        ]);
        setOrganizerBrandName("");
        setOrganizerCampaignTitle("");
        setOrganizerDealSummary("");
        setOrganizerDealCompensation("");
        setOrganizerDealDeliverables("");
        setOrganizerDealLocationType("");
        setOrganizerDealSportFocus("");
        setOrganizerDealAcceptedRoles("");
        setOrganizerDealComplianceNotes("");
        setOrganizerDealTermsVersion("");
        setOrganizerDealDeadline("");
        setStatusMessage("Opportunity published.");
        return;
      }

      await apiClient.createBrandDealOpportunityForPartner(session.access_token, {
        brandName: organizerBrandName.trim(),
        campaignTitle: organizerCampaignTitle.trim(),
        summary: organizerDealSummary.trim(),
        compensation: organizerDealCompensation.trim(),
        deliverables: organizerDealDeliverables.trim(),
        locationType: organizerDealLocationType.trim(),
        sportFocus: organizerDealSportFocus.trim(),
        acceptedRoles: organizerDealAcceptedRoles
          .split(",")
          .map((role) => role.trim())
          .filter(Boolean),
        applicationDeadline: organizerDealDeadline.trim(),
        complianceNotes: organizerDealComplianceNotes.trim() || undefined,
        disclosureRequired: organizerDealDisclosureRequired,
        termsVersion: organizerDealTermsVersion.trim() || undefined,
        complianceStatus: "pending"
      });
      setOrganizerBrandName("");
      setOrganizerCampaignTitle("");
      setOrganizerDealSummary("");
      setOrganizerDealCompensation("");
      setOrganizerDealDeliverables("");
      setOrganizerDealLocationType("");
      setOrganizerDealSportFocus("");
      setOrganizerDealAcceptedRoles("");
      setOrganizerDealComplianceNotes("");
      setOrganizerDealTermsVersion("");
      setOrganizerDealDisclosureRequired(true);
      setOrganizerDealDeadline("");
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Verified NIL deal published.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to publish the NIL deal.");
    } finally {
      setIsOrganizerDealSaving(false);
    }
  }

  async function handleReviewBrandDealApplication(
    applicationId: string,
    status: "in_review" | "offered" | "delivering" | "completed" | "paid" | "declined"
  ): Promise<void> {
    if (!session?.access_token) return;

    setReviewingApplicationId(applicationId);
    try {
      if (sampleVariantEnabled) {
        setOrganizerApplications((current) =>
          current.map((application) =>
            application.id === applicationId
              ? { ...application, status, updatedAt: new Date().toISOString() }
              : application
          )
        );
        setBrandDealOpportunities((current) =>
          current.map((opportunity) =>
            opportunity.applicationId === applicationId
              ? { ...opportunity, applicationStatus: status, applicationCompletedAt: status === "completed" ? new Date().toISOString() : opportunity.applicationCompletedAt, applicationPaidAt: status === "paid" ? new Date().toISOString() : opportunity.applicationPaidAt }
              : opportunity
          )
        );
        setStatusMessage(`NIL application marked ${status.replaceAll("_", " ")}.`);
        return;
      }

      await apiClient.reviewBrandDealApplication(session.access_token, applicationId, { status });
      await refreshAthleteModules(session.access_token);
      setStatusMessage(`NIL application marked ${status.replaceAll("_", " ")}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to review NIL application.");
    } finally {
      setReviewingApplicationId(null);
    }
  }

  async function handleRespondToBrandDealApplication(
    applicationId: string,
    status: "accepted" | "declined" | "withdrawn"
  ): Promise<void> {
    if (!session?.access_token) return;

    setRespondingApplicationId(applicationId);
    try {
      if (sampleVariantEnabled) {
        setBrandDealOpportunities((current) =>
          current.map((opportunity) =>
            opportunity.applicationId === applicationId
              ? {
                  ...opportunity,
                  applicationStatus: status,
                  applicationAcceptedAt: status === "accepted" ? new Date().toISOString() : opportunity.applicationAcceptedAt
                }
              : opportunity
          )
        );
        setStatusMessage(`Deal ${status.replaceAll("_", " ")}.`);
        return;
      }

      await apiClient.respondToBrandDealApplication(session.access_token, applicationId, { status });
      await refreshAthleteModules(session.access_token);
      setStatusMessage(`Deal ${status.replaceAll("_", " ")}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to update your NIL deal response.");
    } finally {
      setRespondingApplicationId(null);
    }
  }

  async function handleSubmitBrandDealProof(opportunityId: string, applicationId: string): Promise<void> {
    if (!session?.access_token) return;

    const note = dealProofNotes[opportunityId]?.trim();
    if (!note) {
      setStatusMessage("Add a short proof note before submitting deliverables.");
      return;
    }

    setProofSubmittingApplicationId(applicationId);
    try {
      if (sampleVariantEnabled) {
        setBrandDealOpportunities((current) =>
          current.map((opportunity) =>
            opportunity.applicationId === applicationId
              ? {
                  ...opportunity,
                  applicationStatus: "proof_submitted",
                  applicationDeliverableProofNote: note
                }
              : opportunity
          )
        );
        setDealProofNotes((current) => ({ ...current, [opportunityId]: "" }));
        setStatusMessage("Deliverable proof submitted.");
        return;
      }

      await apiClient.submitBrandDealProof(session.access_token, applicationId, { note });
      setDealProofNotes((current) => ({
        ...current,
        [opportunityId]: ""
      }));
      await refreshAthleteModules(session.access_token);
      setStatusMessage("Deliverable proof submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit deal proof.");
    } finally {
      setProofSubmittingApplicationId(null);
    }
  }

  async function handleCreateContentReport(
    targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review",
    targetId: string,
    reason: string
  ): Promise<void> {
    if (!session?.access_token) return;

    setReportingTargetId(targetId);
    try {
      if (sampleVariantEnabled && activeUser) {
        const report = {
          id: `sample-report-${Date.now()}`,
          reporterUserId: activeUser.id,
          reporterName: activeUser.displayName,
          targetType,
          targetId,
          targetSummary: reason,
          reason,
          details: reportDetails.trim() || undefined,
          status: "open" as const,
          updatedAt: new Date().toISOString()
        };
        setContentReports((current) => [report, ...current]);
        setMyContentReports((current) => [report, ...current]);
        setReportDetails("");
        setStatusMessage("Report submitted to support.");
        return;
      }

      await apiClient.createContentReport(session.access_token, {
        targetType,
        targetId,
        reason,
        details: reportDetails.trim() || undefined
      });
      setReportDetails("");
      setStatusMessage("Report submitted to support.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to submit report.");
    } finally {
      setReportingTargetId(null);
    }
  }

  async function handleCreateAdminBrandDeal(): Promise<void> {
    const adminAuth = getAdminAuth();

    if (!adminAuth) {
      setStatusMessage("Use an admin account or enter the admin review key first.");
      return;
    }

    if (
      !adminBrandName.trim() ||
      !adminCampaignTitle.trim() ||
      !adminDealSummary.trim() ||
      !adminDealCompensation.trim() ||
      !adminDealDeliverables.trim() ||
      !adminDealLocationType.trim() ||
      !adminDealSportFocus.trim() ||
      !adminDealDeadline.trim()
    ) {
      setStatusMessage("Complete all NIL publishing fields before saving.");
      return;
    }

    setIsAdminDealSaving(true);
    try {
      if (sampleVariantEnabled) {
        const opportunity: BrandDealOpportunity = {
          id: `sample-admin-deal-${Date.now()}`,
          brandName: adminBrandName.trim(),
          campaignTitle: adminCampaignTitle.trim(),
          summary: adminDealSummary.trim(),
          compensation: adminDealCompensation.trim(),
          deliverables: adminDealDeliverables.trim(),
          locationType: adminDealLocationType.trim(),
          sportFocus: adminDealSportFocus.trim(),
          acceptedRoles: [adminDealSportFocus.trim()],
          applicationDeadline: adminDealDeadline.trim(),
          status: "open",
          complianceStatus: "approved",
          disclosureRequired: true,
          flagged: false,
          verifiedOrganization: adminVerifiedOrganization.trim() || adminBrandName.trim()
        };
        setBrandDealOpportunities((current) => [opportunity, ...current]);
        appendSampleAdminAudit({
          actorUserId: activeUser?.id,
          accessMode: "account",
          action: "brand_deal_published",
          outcome: "published",
          targetType: "brand_deal_opportunity",
          targetId: opportunity.id,
          targetLabel: opportunity.campaignTitle,
          details: "Published in sample mode."
        });
        setAdminBrandName("");
        setAdminCampaignTitle("");
        setAdminDealSummary("");
        setAdminDealCompensation("");
        setAdminDealDeliverables("");
        setAdminDealLocationType("");
        setAdminDealSportFocus("");
        setAdminDealDeadline("");
        setAdminVerifiedOrganization("");
        setStatusMessage("NIL opportunity published.");
        return;
      }

      await apiClient.createBrandDealOpportunity(adminAuth, {
        brandName: adminBrandName.trim(),
        campaignTitle: adminCampaignTitle.trim(),
        summary: adminDealSummary.trim(),
        compensation: adminDealCompensation.trim(),
        deliverables: adminDealDeliverables.trim(),
        locationType: adminDealLocationType.trim(),
        sportFocus: adminDealSportFocus.trim(),
        acceptedRoles: [adminDealSportFocus.trim()],
        applicationDeadline: adminDealDeadline.trim(),
        disclosureRequired: true,
        complianceStatus: "approved",
        verifiedOrganization: adminVerifiedOrganization.trim() || undefined
      });
      setAdminBrandName("");
      setAdminCampaignTitle("");
      setAdminDealSummary("");
      setAdminDealCompensation("");
      setAdminDealDeliverables("");
      setAdminDealLocationType("");
      setAdminDealSportFocus("");
      setAdminDealDeadline("");
      setAdminVerifiedOrganization("");
      if (session?.access_token) {
        await refreshAthleteModules(session.access_token);
      }
      setActiveTab("deals");
      setStatusMessage("Verified NIL opportunity published.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to publish NIL opportunity.");
    } finally {
      setIsAdminDealSaving(false);
    }
  }

  async function handleCreateRecruitingProgram(): Promise<void> {
    if (
      !session?.access_token ||
      !programSchoolName.trim() ||
      !programCity.trim() ||
      !programState.trim() ||
      !programConference.trim() ||
      !programCrossCountryFocus.trim() ||
      !programCultureNote.trim() ||
      !programRosterSize.trim()
    ) {
      return;
    }

    setIsRecruitingProgramSaving(true);
    try {
      const standards = parseRecruitingStandards();
      const useLocalCoachPreviewFlow =
        (sampleVariantEnabled || previewOverridesEnabled) &&
        coachViewEnabled &&
        activeUser &&
        coachVerification?.status !== "verified";

      if (useLocalCoachPreviewFlow) {
        const previewProgram = buildPreviewProgramLinkedClub(
          {
            id: `preview-program-${Date.now()}`,
            schoolName: programSchoolName.trim(),
            level: programLevel,
            division: programDivision,
            city: programCity.trim(),
            state: programState.trim(),
            conference: programConference.trim(),
            contacts: {
              website: programWebsite.trim() || undefined,
              coachName: programCoachContactName.trim() || undefined,
              coachEmail: programCoachContactEmail.trim() || undefined,
              admissionsEmail: programAdmissionsContactEmail.trim() || undefined
            },
            crossCountryFocus: programCrossCountryFocus.trim(),
            cultureNote: programCultureNote.trim(),
            rosterSize: Number(programRosterSize),
            verificationStatus: "verified",
            providedByCoachName: activeUser.displayName,
            providedByOrganization: effectiveCoachVerification?.organizationName ?? programSchoolName.trim(),
            editableByCoach: true,
            claimableByCoach: false,
            standardsSource: "verified_program",
            standards: standards.map((standard, index) => ({
              id: `preview-standard-${Date.now()}-${index}`,
              ...standard
            })),
            estimatedBands: [],
            compareMetrics: {
              freshmanEntryBand: undefined,
              sourceLabel: "Verified by program",
              dataStatus: "verified_program",
              reviewCount: 0,
              verifiedReviewCount: 0,
              currentMemberCount: 0,
              claimedMemberCount: 0,
              entryBandStatus: standards.length ? "verified" : "missing",
              contactLevel:
                programCoachContactEmail.trim() && programAdmissionsContactEmail.trim()
                  ? "coach_and_admissions"
                  : programCoachContactEmail.trim()
                    ? "coach_only"
                    : programAdmissionsContactEmail.trim()
                      ? "admissions_only"
                      : programWebsite.trim()
                        ? "website_only"
                        : "limited",
              completenessScore: 72,
              completenessTier: "strong",
              missingSignals: []
            },
            members: [],
            reviews: [],
            isBookmarked: false
          },
          { claimAsCoach: true }
        );

        upsertRecruitingProgram(previewProgram);
        resetRecruitingProgramDraft();
        setStatusMessage("Program published in preview mode.");
        return;
      }

      const payload = {
        schoolName: programSchoolName.trim(),
        level: programLevel,
        division: programDivision,
        city: programCity.trim(),
        state: programState.trim(),
        conference: programConference.trim(),
        website: programWebsite.trim() || undefined,
        coachContactName: programCoachContactName.trim() || undefined,
        coachContactEmail: programCoachContactEmail.trim() || undefined,
        admissionsContactEmail: programAdmissionsContactEmail.trim() || undefined,
        crossCountryFocus: programCrossCountryFocus.trim(),
        cultureNote: programCultureNote.trim(),
        rosterSize: Number(programRosterSize),
        standards
      };
      const response = editingRecruitingProgramId
        ? await apiClient.updateRecruitingProgram(session.access_token, editingRecruitingProgramId, payload)
        : await apiClient.createRecruitingProgram(session.access_token, payload);
      upsertRecruitingProgram(response.program);
      resetRecruitingProgramDraft();
      await Promise.all([
        refreshAthleteModules(session.access_token),
        refreshTeamData(session.access_token, response.program.linkedClubId ?? null)
      ]);
      setStatusMessage(editingRecruitingProgramId ? "Program details updated." : "Program published.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to save program details.");
    } finally {
      setIsRecruitingProgramSaving(false);
    }
  }

  async function handleCreateRecruitingReview(
    programId: string,
    input: { rating: number; body: string; anonymous?: boolean }
  ): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    setReviewSubmittingProgramId(programId);
    try {
      if (sampleVariantEnabled && activeUser) {
        setRecruitingPrograms((current) =>
          current.map((program) =>
            program.id === programId
              ? {
                  ...program,
                  reviews: [
                    {
                      id: `sample-review-${Date.now()}`,
                      authorUserId: activeUser.id,
                      authorLabel: input.anonymous ? "Verified anonymous athlete" : activeUser.displayName,
                      rating: input.rating,
                      body: input.body,
                      anonymous: Boolean(input.anonymous),
                      verifiedClaim: true,
                      createdAt: new Date().toISOString(),
                      isAuthoredByCurrentUser: true
                    },
                    ...program.reviews
                  ],
                  compareMetrics: {
                    ...program.compareMetrics,
                    reviewCount: program.compareMetrics.reviewCount + 1,
                    verifiedReviewCount: program.compareMetrics.verifiedReviewCount + 1
                  }
                }
              : program
          )
        );
        setStatusMessage("Program review posted.");
        return;
      }

      const response = await apiClient.createRecruitingProgramReview(session.access_token, programId, input);
      upsertRecruitingProgram(response.program);
      setStatusMessage("Program review posted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to save the review.");
    } finally {
      setReviewSubmittingProgramId(null);
    }
  }

  async function handleClaimRecruitingProgram(programId: string): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    setClaimingRecruitingProgramId(programId);
    try {
      const useLocalCoachPreviewFlow =
        (sampleVariantEnabled || previewOverridesEnabled) &&
        coachViewEnabled &&
        activeUser &&
        coachVerification?.status !== "verified";

      if (useLocalCoachPreviewFlow) {
        const existingProgram = recruitingPrograms.find((program) => program.id === programId);
        if (!existingProgram) {
          setStatusMessage("Program not found.");
          return;
        }

        const previewProgram = buildPreviewProgramLinkedClub(existingProgram, { claimAsCoach: true });
        upsertRecruitingProgram(previewProgram);
        setStatusMessage("Program claimed in preview mode. Coach team workspace is now linked.");
        return;
      }

      const response = await apiClient.claimRecruitingProgram(session.access_token, programId);
      upsertRecruitingProgram(response.program);
      await Promise.all([
        refreshAthleteModules(session.access_token),
        refreshTeamData(session.access_token, response.program.linkedClubId ?? null)
      ]);
      setStatusMessage(
        response.program.linkedClubId
          ? "Program claimed. Coach team workspace is now linked."
          : "Program claimed."
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to claim this program.");
    } finally {
      setClaimingRecruitingProgramId(null);
    }
  }

  async function handleClaimRecruitingMember(memberProfileId: string): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    setClaimingProgramMemberId(memberProfileId);
    try {
      if ((sampleVariantEnabled || previewOverridesEnabled) && activeUser) {
        const existingProgram = recruitingPrograms.find((program) =>
          program.members.some((member) => member.id === memberProfileId)
        );

        if (!existingProgram) {
          setStatusMessage("Unable to find that roster profile.");
          return;
        }

        const claimedProgramBase: RecruitingProgram = {
          ...existingProgram,
          members: existingProgram.members.map((member) =>
            member.id === memberProfileId
              ? {
                  ...member,
                  claimStatus: "claimed_by_you",
                  claimedByUserId: activeUser.id,
                  claimedByName: activeUser.displayName
                }
              : member
          )
        };
        const claimedProgram =
          existingProgram.linkedClubId || existingProgram.linkedClubName
            ? buildPreviewProgramLinkedClub(claimedProgramBase, { clubRole: "member" })
            : claimedProgramBase;

        upsertRecruitingProgram(claimedProgram);
        setStatusMessage(
          claimedProgram.linkedClubId
            ? "Roster profile claimed. Team workspace is now linked."
            : "Roster profile claimed."
        );
        return;
      }

      const response = await apiClient.claimRecruitingProgramMember(session.access_token, memberProfileId);
      upsertRecruitingProgram(response.program);
      await Promise.all([
        refreshAthleteModules(session.access_token),
        refreshTeamData(session.access_token, response.program.linkedClubId ?? null)
      ]);
      setStatusMessage(
        response.program.linkedClubId
          ? "Roster profile claimed. Team workspace is now linked."
          : "Roster profile claimed."
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to claim this roster profile.");
    } finally {
      setClaimingProgramMemberId(null);
    }
  }

  async function handleSaveRecruitingMemberProfile(
    memberProfileId: string,
    input: RecruitingMemberPersonalDraft
  ): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    setSavingProgramMemberId(memberProfileId);
    try {
      if (sampleVariantEnabled) {
        setRecruitingPrograms((current) =>
          current.map((program) => ({
            ...program,
            members: program.members.map((member) =>
              member.id === memberProfileId
                ? {
                    ...member,
                    favoriteMovie: input.favoriteMovie.trim() || undefined,
                    favoriteAthlete: input.favoriteAthlete.trim() || undefined,
                    personalNote: input.personalNote.trim() || undefined
                  }
                : member
            )
          }))
        );
        setStatusMessage("Personal profile details saved.");
        return;
      }

      const response = await apiClient.updateRecruitingProgramMemberProfile(session.access_token, memberProfileId, {
        favoriteMovie: input.favoriteMovie.trim() || undefined,
        favoriteAthlete: input.favoriteAthlete.trim() || undefined,
        personalNote: input.personalNote.trim() || undefined
      });
      upsertRecruitingProgram(response.program);
      setStatusMessage("Personal profile details saved.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to save personal profile details.");
    } finally {
      setSavingProgramMemberId(null);
    }
  }

  async function handleStartRecruitingConversation(targetUserId: string, displayName: string): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    setIsConversationCreating(true);
    try {
      if (sampleVariantEnabled && activeUser) {
        const existingConversation = chatConversations.find(
          (conversation) =>
            conversation.type === "recruiting" &&
            conversation.participants.some((participant) => participant.userId === targetUserId)
        );

        if (existingConversation) {
          setSelectedConversationId(existingConversation.id);
          setChatMessages(sampleConversationMessages[existingConversation.id] ?? []);
          setActiveTab("chat");
          setStatusMessage("Opened recruiting conversation.");
          return;
        }

        const createdAt = new Date().toISOString();
        const newConversation: ChatConversationSummary = {
          id: `sample-recruiting-${Date.now()}`,
          title: displayName,
          type: "recruiting",
          participants: [
            { userId: activeUser.id, displayName: activeUser.displayName, role: "athlete", lastReadAt: createdAt },
            { userId: targetUserId, displayName, role: "athlete" }
          ],
          unreadCount: 0,
          updatedAt: createdAt
        };
        setChatConversations((current) => [newConversation, ...current]);
        setSampleConversationMessages((current) => ({ ...current, [newConversation.id]: [] }));
        setChatMessages([]);
        setSelectedConversationId(newConversation.id);
        setActiveTab("chat");
        setStatusMessage("Opened recruiting conversation.");
        return;
      }

      const response = await apiClient.createChatConversation(session.access_token, {
        title: displayName,
        type: "recruiting",
        participantUserIds: [targetUserId]
      });
      setActiveTab("chat");
      await refreshChatState(session.access_token, undefined, response.conversation.id);
      setStatusMessage(`Opened a conversation with ${displayName}.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to start this conversation.");
    } finally {
      setIsConversationCreating(false);
    }
  }

  async function handleSearchDirectory(): Promise<void> {
    if (!session?.access_token) return;
    if (sampleVariantEnabled) {
      const query = directorySearch.trim().toLowerCase();
      const sampleData = activeUser ? buildSampleSessionOverlay(activeUser) : null;
      const sourceUsers = sampleData?.chat.directoryUsers ?? directoryUsers;
      setDirectoryUsers(
        sourceUsers.filter((user) =>
          !query ? true : `${user.displayName} ${user.homeCity}`.toLowerCase().includes(query)
        )
      );
      return;
    }

    try {
      await searchDirectory(session.access_token, directorySearch);
    } catch {
      setStatusMessage("Unable to search athletes and coaches.");
    }
  }

  function handleToggleChatParticipant(userId: string): void {
    setSelectedChatParticipantIds((current) =>
      current.includes(userId) ? current.filter((participantId) => participantId !== userId) : [...current, userId]
    );
  }

  async function handleCreateConversation(): Promise<void> {
    if (!session?.access_token || !selectedChatParticipantIds.length) return;
    setIsConversationCreating(true);
    try {
      if (sampleVariantEnabled && activeUser) {
        const selectedParticipants = directoryUsers.filter((user) => selectedChatParticipantIds.includes(user.id));
        const fallbackTitle =
          selectedParticipants.map((user) => user.displayName).join(", ") ||
          (newConversationType === "team" ? "Team Conversation" : "Recruiting Conversation");
        const createdAt = new Date().toISOString();
        const conversationId = `sample-conversation-${Date.now()}`;
        const newConversation: ChatConversationSummary = {
          id: conversationId,
          title: newConversationTitle.trim() || fallbackTitle,
          type: newConversationType,
          clubId: newConversationClubId ?? undefined,
          participants: [
            { userId: activeUser.id, displayName: activeUser.displayName, role: "athlete", lastReadAt: createdAt },
            ...selectedParticipants.map((participant) => ({
              userId: participant.id,
              displayName: participant.displayName,
              role: "athlete" as const
            }))
          ],
          unreadCount: 0,
          updatedAt: createdAt
        };
        setChatConversations((current) => [newConversation, ...current]);
        setSampleConversationMessages((current) => ({ ...current, [conversationId]: [] }));
        setChatMessages([]);
        setSelectedConversationId(conversationId);
        setNewConversationTitle("");
        setSelectedChatParticipantIds([]);
        setDirectorySearch("");
        setDirectoryUsers(activeUser ? buildSampleSessionOverlay(activeUser).chat.directoryUsers : []);
        setIsChatComposerOpen(false);
        setStatusMessage("Sample conversation created.");
        return;
      }

      const selectedParticipantNames = directoryUsers
        .filter((user) => selectedChatParticipantIds.includes(user.id))
        .map((user) => user.displayName);
      const fallbackTitle =
        selectedParticipantNames.join(", ") || (newConversationType === "team" ? "Team Conversation" : "Recruiting Conversation");
      const response = await apiClient.createChatConversation(session.access_token, {
        title: newConversationTitle.trim() || fallbackTitle,
        type: newConversationType,
        clubId: newConversationClubId ?? undefined,
        participantUserIds: selectedChatParticipantIds
      });
      setNewConversationTitle("");
      setSelectedChatParticipantIds([]);
      setDirectorySearch("");
      setDirectoryUsers([]);
      setIsChatComposerOpen(false);
      await refreshChatState(session.access_token, undefined, response.conversation.id);
      await searchDirectory(session.access_token);
      setStatusMessage("Conversation created.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to create conversation.");
    } finally {
      setIsConversationCreating(false);
    }
  }

  async function handleSelectConversation(conversationId: string): Promise<void> {
    if (!session?.access_token) return;
    try {
      setIsChatComposerOpen(false);
      if (sampleVariantEnabled) {
        setSelectedConversationId(conversationId);
        setChatMessages(sampleConversationMessages[conversationId] ?? []);
        setChatConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation
          )
        );
        return;
      }

      await refreshChatState(session.access_token, undefined, conversationId);
    } catch {
      setStatusMessage("Unable to load that conversation.");
    }
  }

  function handleBackToConversationList(): void {
    setSelectedConversationId(null);
    setChatMessages([]);
    chatMessagesRef.current = [];
    setIsChatAttachmentOptionsOpen(false);
    setChatAttachmentDraft(undefined);
  }

  function handleChangeChatDraft(value: string): void {
    setChatDraft(value);

    if (selectedConversationId && value.trim()) {
      sendTypingEvent(selectedConversationId);
    }
  }

  async function markConversationRead(conversationId: string): Promise<void> {
    if (!session?.access_token) {
      return;
    }

    try {
      if (sampleVariantEnabled) {
        setConversationUnreadCount(conversationId, 0);
        return;
      }
      await apiClient.markChatConversationRead(session.access_token, conversationId);
      setConversationUnreadCount(conversationId, 0);
    } catch {
      setStatusMessage("Unable to sync conversation read state.");
    }
  }

  async function handleSendChatMessage(): Promise<void> {
    if (!session?.access_token || !selectedConversationId || (!chatDraft.trim() && !chatAttachmentDraft)) return;
    setIsChatSending(true);
    const messageBody = chatDraft.trim();
    const selectedAttachment = chatAttachmentDraft;
    let attachments:
      | Array<{
          fileName: string;
          kind: UploadKind;
          mimeType?: string;
          sizeBytes?: number;
          storageBucket?: string;
          storageObjectPath?: string;
        }>
      | undefined;
    const optimisticMessageId = `temp-${Date.now()}`;
    const optimisticMessage: ChatMessageView = {
      id: optimisticMessageId,
      conversationId: selectedConversationId,
      senderId: activeUser?.id ?? session.user.id,
      senderName: activeUser?.displayName ?? activeUser?.email ?? "You",
      body: messageBody || "Sent an attachment",
      attachments: selectedAttachment
        ? [
            {
              id: `temp-attachment-${Date.now()}`,
              messageId: optimisticMessageId,
              uploaderId: activeUser?.id ?? session.user.id,
              fileName: selectedAttachment.name,
              fileUrl: selectedAttachment.uri,
              kind: resolveUploadKind(selectedAttachment.name, selectedAttachment.mimeType),
              mimeType: selectedAttachment.mimeType,
              sizeBytes: selectedAttachment.sizeBytes,
              uploadedAt: new Date().toISOString()
            }
          ]
        : [],
      createdAt: new Date().toISOString(),
      deliveryStatus: "sending"
    };
    try {
      if (sampleVariantEnabled) {
        const deliveredMessage: ChatMessageView = {
          ...optimisticMessage,
          id: `sample-message-${Date.now()}`,
          deliveryStatus: undefined
        };
        const nextMessages = [...(sampleConversationMessages[selectedConversationId] ?? []), deliveredMessage];
        setSampleConversationMessages((current) => ({ ...current, [selectedConversationId]: nextMessages }));
        setChatMessages(nextMessages);
        setChatConversations((current) =>
          current.map((conversation) =>
            conversation.id === selectedConversationId
              ? {
                  ...conversation,
                  latestMessage: deliveredMessage,
                  updatedAt: deliveredMessage.createdAt,
                  unreadCount: 0
                }
              : conversation
          )
        );
        setChatDraft("");
        setChatAttachmentDraft(undefined);
        setIsChatAttachmentOptionsOpen(false);
        setStatusMessage("Sample message sent.");
        return;
      }

      if (selectedAttachment) {
        if (!supabase) {
          throw new Error("Supabase mobile client is not configured for direct uploads.");
        }

        const preparedAttachment = await apiClient.prepareChatAttachment(session.access_token, selectedConversationId, {
          fileName: selectedAttachment.name,
          kind: resolveUploadKind(selectedAttachment.name, selectedAttachment.mimeType),
          mimeType: selectedAttachment.mimeType,
          sizeBytes: selectedAttachment.sizeBytes
        });
        const fileResponse = await fetch(selectedAttachment.uri);
        const fileBody = await fileResponse.blob();
        const uploadResponse = await supabase.storage
          .from(preparedAttachment.attachment.bucket)
          .uploadToSignedUrl(
            preparedAttachment.attachment.objectPath,
            preparedAttachment.attachment.token,
            fileBody,
            {
              contentType: selectedAttachment.mimeType
            }
          );

        if (uploadResponse.error) {
          throw uploadResponse.error;
        }

        attachments = [
          {
            fileName: preparedAttachment.attachment.fileName,
            kind: preparedAttachment.attachment.kind,
            mimeType: preparedAttachment.attachment.mimeType,
            sizeBytes: preparedAttachment.attachment.sizeBytes,
            storageBucket: preparedAttachment.attachment.bucket,
            storageObjectPath: preparedAttachment.attachment.objectPath
          }
        ];
      }

      setChatDraft("");
      setChatAttachmentDraft(undefined);
      setIsChatAttachmentOptionsOpen(false);
      appendChatMessageIfMissing(optimisticMessage);
      if (selectedConversation) {
        upsertConversation({
          ...selectedConversation,
          latestMessage: optimisticMessage,
          unreadCount: 0,
          updatedAt: optimisticMessage.createdAt
        });
      }
      const response = await apiClient.sendChatMessage(session.access_token, selectedConversationId, {
        body: messageBody || undefined,
        attachments
      });
      replaceOptimisticMessage(optimisticMessageId, response.message);
      setChatDraft("");
      if (selectedConversation) {
        upsertConversation({
          ...selectedConversation,
          latestMessage: response.message,
          unreadCount: 0,
          updatedAt: response.message.createdAt
        });
      }
      setStatusMessage("Message sent.");
    } catch {
      markOptimisticMessageFailed(optimisticMessageId);
      setStatusMessage("Unable to send message.");
    } finally {
      setIsChatSending(false);
    }
  }

  function handleCycleCoachRoleFilter(): void {
    const filterOrder: Array<CoachDisciplineRole | "all"> = ["all", ...coachDisciplineRoleOrder];
    const currentIndex = filterOrder.indexOf(coachRoleFilter);
    setCoachRoleFilter(filterOrder[(currentIndex + 1) % filterOrder.length]);
  }

  function handleCycleCoachGroupFilter(): void {
    const filterOrder = ["all", ...coachGroups.map((group) => group.id)];
    const currentIndex = filterOrder.indexOf(coachGroupFilter);
    setCoachGroupFilter(filterOrder[(currentIndex + 1) % filterOrder.length]);
  }

  function handleCycleCoachGroupDraftParent(): void {
    const parentOrder = [null, ...coachGroups.map((group) => group.id)];
    const currentIndex = parentOrder.indexOf(coachGroupDraftParentId);
    setCoachGroupDraftParentId(parentOrder[(currentIndex + 1) % parentOrder.length]);
  }

  async function handleCreateCoachGroup(): Promise<void> {
    const name = coachGroupDraftName.trim();
    if (!name) {
      setStatusMessage("Enter a group name first.");
      return;
    }

    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before creating a coach group.");
        return;
      }

      try {
        const response = await apiClient.createCoachGroup(session.access_token, selectedClubId, {
          name,
          parentGroupId: coachGroupDraftParentId ?? undefined
        });
        setCoachGroups((current) => [
          ...current,
          {
            id: response.group.id,
            name: response.group.name,
            parentId: response.group.parentGroupId
          }
        ]);
        setCoachGroupDraftName("");
        setStatusMessage(`Added ${name} to the coach group structure.`);
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to create the coach group.");
      }
      return;
    }

    const nextGroupId = `preview-group-${Date.now()}`;
    setCoachGroups((current) => [
      ...current,
      {
        id: nextGroupId,
        name,
        parentId: coachGroupDraftParentId ?? undefined
      }
    ]);
    setCoachGroupDraftName("");
    setStatusMessage(`Added ${name} to the coach group structure.`);
  }

  function handleResetCoachFilters(): void {
    setCoachRoleFilter("all");
    setCoachGroupFilter("all");
  }

  function handleCycleMemberDiscipline(userId: string): void {
    setCoachMemberProfiles((current) => {
      const existingProfile = current[userId];
      return {
        ...current,
        [userId]: {
          ...existingProfile,
          discipline: getNextCoachDisciplineRole(existingProfile?.discipline)
        }
      };
    });
  }

  function handleChangeCoachMemberNotes(userId: string, value: string): void {
    setCoachMemberProfiles((current) => {
      const existingProfile = current[userId];
      return {
        ...current,
        [userId]: {
          ...existingProfile,
          discipline: existingProfile?.discipline ?? coachDisciplineRoleOrder[0],
          groupIds: existingProfile?.groupIds ?? [],
          coachNotes: value
        }
      };
    });
  }

  async function handleSaveCoachMemberNotes(userId: string): Promise<void> {
    const notes = coachMemberProfiles[userId]?.coachNotes ?? "";

    if (sampleVariantEnabled || previewOverridesEnabled) {
      setCoachMemberProfiles((current) => {
        const existingProfile = current[userId];
        return {
          ...current,
          [userId]: {
            ...existingProfile,
            discipline: existingProfile?.discipline ?? coachDisciplineRoleOrder[0],
            groupIds: existingProfile?.groupIds ?? [],
            coachNotes: notes,
            coachNotesUpdatedAt: notes.trim() ? new Date().toISOString() : undefined,
            coachNotesUpdatedByLabel: notes.trim() ? activeUser?.displayName ?? "Coach" : undefined
          }
        };
      });
      setStatusMessage("Coach notes saved.");
      return;
    }

    if (!session?.access_token || !selectedClubId) {
      setStatusMessage("Select a team before saving coach notes.");
      return;
    }

    setSavingCoachNotesUserId(userId);

    try {
      const response = await apiClient.updateCoachMemberNotes(session.access_token, selectedClubId, userId, notes);
      setCoachMemberProfiles((current) => {
        const existingProfile = current[userId];
        return {
          ...current,
          [userId]: {
            discipline: response.member.discipline,
            groupIds: response.member.groupIds,
            coachNotes: response.member.coachNotes ?? "",
            coachNotesUpdatedAt: response.member.coachNotesUpdatedAt,
            coachNotesUpdatedByLabel: response.member.coachNotesUpdatedByLabel ?? existingProfile?.coachNotesUpdatedByLabel
          }
        };
      });
      setStatusMessage("Coach notes saved.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to save coach notes.");
    } finally {
      setSavingCoachNotesUserId(null);
    }
  }

  async function handleCycleCoachAttendanceStatus(eventId: string, userId: string): Promise<void> {
    const key = getCoachAttendanceKey(eventId, userId);
    const currentStatus = coachAttendanceStatuses[key];

    if (sampleVariantEnabled || previewOverridesEnabled) {
      setCoachAttendanceStatuses((current) => {
        const existing = current[key];
        const next = getNextCoachAttendanceStatus(existing);

        if (!next) {
          const { [key]: _removed, ...rest } = current;
          return rest;
        }

        return {
          ...current,
          [key]: next
        };
      });
      setCoachAttendanceMetadata((current) => {
        const nextStatus = getNextCoachAttendanceStatus(currentStatus);

        if (!nextStatus) {
          const { [key]: _removed, ...rest } = current;
          return rest;
        }

        return {
          ...current,
          [key]: {
            markedAt: new Date().toISOString(),
            markedByLabel: activeUser?.displayName ?? "Coach"
          }
        };
      });
      return;
    }

    if (!session?.access_token) {
      setStatusMessage("Sign in again before updating attendance.");
      return;
    }

    try {
      const nextStatus = getNextCoachAttendanceStatus(currentStatus) ?? null;
      const response = await apiClient.setEventAttendanceStatus(session.access_token, eventId, userId, nextStatus);
      applyCoachAttendanceUpdate(eventId, userId, response.attendance);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to update attendance.");
    }
  }

  function applyCoachAttendanceUpdate(
    eventId: string,
    userId: string,
    attendance: {
      status?: CoachAttendanceStatus;
      markedAt?: string;
      markedByLabel?: string;
    }
  ): void {
    const key = getCoachAttendanceKey(eventId, userId);

    setCoachAttendanceStatuses((current) => {
      if (!attendance.status) {
        const { [key]: _removed, ...rest } = current;
        return rest;
      }

      return {
        ...current,
        [key]: attendance.status
      };
    });
    setCoachAttendanceMetadata((current) => {
      if (!attendance.status) {
        const { [key]: _removed, ...rest } = current;
        return rest;
      }

      return {
        ...current,
        [key]: {
          markedAt: attendance.markedAt,
          markedByLabel: attendance.markedByLabel
        }
      };
    });
    setEventAttendees((current) => ({
      ...current,
      [eventId]: (current[eventId] ?? []).map((attendee) =>
        attendee.userId === userId
          ? {
              ...attendee,
              attendanceStatus: attendance.status ?? undefined,
              attendanceMarkedAt: attendance.markedAt ?? undefined,
              attendanceMarkedByLabel: attendance.markedByLabel ?? undefined
            }
          : attendee
      )
    }));
  }

  async function handleBulkSetCoachAttendanceStatus(
    eventId: string,
    userIds: string[],
    status: CoachAttendanceStatus | null
  ): Promise<void> {
    const dedupedUserIds = [...new Set(userIds.filter(Boolean))];

    if (!dedupedUserIds.length) {
      setStatusMessage("No athletes matched that bulk attendance action.");
      return;
    }

    if (sampleVariantEnabled || previewOverridesEnabled) {
      const markedAt = new Date().toISOString();
      const markedByLabel = activeUser?.displayName ?? "Coach";

      setCoachAttendanceStatuses((current) => {
        const next = { ...current };

        for (const userId of dedupedUserIds) {
          const key = getCoachAttendanceKey(eventId, userId);
          if (!status) {
            delete next[key];
          } else {
            next[key] = status;
          }
        }

        return next;
      });
      setCoachAttendanceMetadata((current) => {
        const next = { ...current };

        for (const userId of dedupedUserIds) {
          const key = getCoachAttendanceKey(eventId, userId);
          if (!status) {
            delete next[key];
          } else {
            next[key] = { markedAt, markedByLabel };
          }
        }

        return next;
      });
      setEventAttendees((current) => ({
        ...current,
        [eventId]: (current[eventId] ?? []).map((attendee) =>
          dedupedUserIds.includes(attendee.userId)
            ? {
                ...attendee,
                attendanceStatus: status ?? undefined,
                attendanceMarkedAt: status ? markedAt : undefined,
                attendanceMarkedByLabel: status ? markedByLabel : undefined
              }
            : attendee
        )
      }));
      return;
    }

    if (!session?.access_token) {
      setStatusMessage("Sign in again before updating attendance.");
      return;
    }

    try {
      const responses = await Promise.all(
        dedupedUserIds.map(async (userId) => ({
          userId,
          response: await apiClient.setEventAttendanceStatus(session.access_token, eventId, userId, status)
        }))
      );

      for (const entry of responses) {
        applyCoachAttendanceUpdate(eventId, entry.userId, entry.response.attendance);
      }

      setStatusMessage(
        status
          ? `Updated attendance for ${dedupedUserIds.length} athlete${dedupedUserIds.length === 1 ? "" : "s"}.`
          : `Cleared attendance marks for ${dedupedUserIds.length} athlete${dedupedUserIds.length === 1 ? "" : "s"}.`
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to update bulk attendance.");
    }
  }

  async function handleToggleMemberGroup(userId: string, groupId: string): Promise<void> {
    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before updating group placements.");
        return;
      }

      try {
        await apiClient.toggleCoachGroupMember(session.access_token, selectedClubId, groupId, userId);
        setCoachMemberProfiles((current) => {
          const existingProfile = current[userId];
          const currentGroupIds = existingProfile?.groupIds ?? [];
          const nextGroupIds = currentGroupIds.includes(groupId)
            ? currentGroupIds.filter((currentGroupId) => currentGroupId !== groupId)
            : [...currentGroupIds, groupId];

          return {
            ...current,
            [userId]: {
              ...existingProfile,
              discipline: existingProfile?.discipline ?? coachDisciplineRoleOrder[0],
              groupIds: nextGroupIds
            }
          };
        });
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to update group membership.");
      }
      return;
    }

    setCoachMemberProfiles((current) => {
      const existingProfile = current[userId];
      const currentGroupIds = existingProfile?.groupIds ?? [];
      const nextGroupIds = currentGroupIds.includes(groupId)
        ? currentGroupIds.filter((currentGroupId) => currentGroupId !== groupId)
        : [...currentGroupIds, groupId];

      return {
        ...current,
        [userId]: {
          ...existingProfile,
          discipline: existingProfile?.discipline ?? coachDisciplineRoleOrder[0],
          groupIds: nextGroupIds
        }
      };
    });
  }

  function handleToggleCoachAssignmentAll(): void {
    setCoachAssignmentTargetSelection((current) => ({
      selectedAll: !current.selectedAll,
      selectedGroupIds: !current.selectedAll ? [] : current.selectedGroupIds,
      selectedMemberIds: !current.selectedAll ? [] : current.selectedMemberIds
    }));
  }

  function handleToggleCoachAssignmentGroup(groupId: string): void {
    setCoachAssignmentTargetSelection((current) => ({
      ...current,
      selectedAll: false,
      selectedGroupIds: current.selectedGroupIds.includes(groupId)
        ? current.selectedGroupIds.filter((currentGroupId) => currentGroupId !== groupId)
        : [...current.selectedGroupIds, groupId]
    }));
  }

  function handleToggleCoachAssignmentMember(userId: string): void {
    setCoachAssignmentTargetSelection((current) => ({
      ...current,
      selectedAll: false,
      selectedMemberIds: current.selectedMemberIds.includes(userId)
        ? current.selectedMemberIds.filter((memberId) => memberId !== userId)
        : [...current.selectedMemberIds, userId]
    }));
  }

  function handleToggleCoachAssignmentExpandedSection(section: "groups" | "members"): void {
    setCoachAssignmentExpandedSections((current) => ({
      ...current,
      [section]: !current[section]
    }));
  }

  function handleOpenCoachAssignmentTargets(): void {
    const title = coachAssignmentTitle.trim();
    const description = coachAssignmentDescription.trim();
    if (!title || !description) {
      setStatusMessage("Add a title and description before moving to assignment recipients.");
      return;
    }

    setTeamCoachActionMode("assignmentTargets");
  }

  function handleCycleCoachAssignmentType(): void {
    const typeOrder: CoachAssignment["type"][] = [
      "easy_run",
      "tempo",
      "track_session",
      "long_run",
      "strength",
      "race_prep",
      "recovery"
    ];
    const currentIndex = typeOrder.indexOf(coachAssignmentType);
    setCoachAssignmentType(typeOrder[(currentIndex + 1) % typeOrder.length]);
  }

  function handleCycleCoachAssignmentKind(): void {
    setCoachAssignmentKind((current) => (current === "training" ? "upload" : "training"));
  }

  async function handleCreateCoachAssignment(): Promise<void> {
    const title = coachAssignmentTitle.trim();
    const description = coachAssignmentDescription.trim();
    if (!title || !description) {
      setStatusMessage("Add a title and description before creating a coach assignment.");
      return;
    }

    const recipients = getCoachAssignmentRecipients(coachRosterMembers, coachGroups, coachAssignmentTargetSelection);
    const targetLabels = getCoachAssignmentTargetLabels(coachAssignmentTargetSelection, coachGroups, coachRosterMembers);

    if (!recipients.length) {
      setStatusMessage("Select at least one group or athlete before confirming the assignment.");
      return;
    }

    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before creating a coach assignment.");
        return;
      }

      try {
        const response = await apiClient.createCoachAssignment(session.access_token, selectedClubId, {
          title,
          description,
          dueAt: coachAssignmentDueAt.trim() || new Date().toISOString(),
          type: coachAssignmentType,
          kind: coachAssignmentKind,
          externalUrl: coachAssignmentExternalUrl.trim() || undefined,
          selectedAll: coachAssignmentTargetSelection.selectedAll,
          selectedGroupIds: coachAssignmentTargetSelection.selectedGroupIds,
          selectedMemberIds: coachAssignmentTargetSelection.selectedMemberIds
        });
        setCoachPreviewAssignments((current) => [response.assignment, ...current]);
        setCoachAssignmentTitle("");
        setCoachAssignmentDescription("");
        setCoachAssignmentDueAt("");
        setCoachAssignmentExternalUrl("");
        setCoachAssignmentTargetSelection({
          selectedAll: true,
          selectedGroupIds: [],
          selectedMemberIds: []
        });
        setCoachAssignmentExpandedSections({
          groups: false,
          members: false
        });
        setIsCoachAssignmentComposerOpen(false);
        setTeamCoachActionMode(null);
        setStatusMessage(`Saved ${title} for ${targetLabels.join(", ").toLowerCase()}.`);
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to create the coach assignment.");
      }
      return;
    }

    setCoachPreviewAssignments((current) => [
      {
        id: `preview-assignment-${Date.now()}`,
        title,
        description,
        dueAt: coachAssignmentDueAt.trim() || new Date().toISOString(),
        type: coachAssignmentType,
        kind: coachAssignmentKind,
        targetLabels,
        recipientCount: recipients.length,
        completedAthleteNames: recipients
          .slice(0, Math.max(1, Math.min(3, Math.floor(recipients.length / 2) || 1)))
          .map((recipient) => recipient.displayName),
        submissionSummaries: recipients.map((recipient, index) => ({
          athleteId: recipient.userId,
          athleteName: recipient.displayName,
          status: index === 0 ? "submitted" : index === 1 ? "reviewed" : "assigned",
          submittedAt: index <= 1 ? new Date().toISOString() : undefined,
          reviewedAt: index === 1 ? new Date().toISOString() : undefined
        })),
        externalUrl: coachAssignmentExternalUrl.trim() || undefined
      },
      ...current
    ]);
    setCoachAssignmentTitle("");
    setCoachAssignmentDescription("");
    setCoachAssignmentDueAt("");
    setCoachAssignmentExternalUrl("");
    setCoachAssignmentTargetSelection({
      selectedAll: true,
      selectedGroupIds: [],
      selectedMemberIds: []
    });
    setCoachAssignmentExpandedSections({
      groups: false,
      members: false
    });
  setIsCoachAssignmentComposerOpen(false);
  setTeamCoachActionMode(null);
  setStatusMessage(`Saved ${title} for ${targetLabels.join(", ").toLowerCase()}.`);
  }

  async function handleReviewCoachAssignmentSubmission(
    assignmentId: string,
    athleteId: string,
    athleteName: string,
    coachReviewNote?: string
  ): Promise<void> {
    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before reviewing an assignment.");
        return;
      }

      try {
        const response = await apiClient.reviewCoachAssignmentSubmission(
          session.access_token,
          selectedClubId,
          assignmentId,
          {
            athleteId,
            coachReviewNote: coachReviewNote?.trim() ? coachReviewNote.trim() : undefined
          }
        );
        setCoachPreviewAssignments((current) =>
          current.map((assignment) => (assignment.id === assignmentId ? response.assignment : assignment))
        );
        setStatusMessage(
          coachReviewNote?.trim()
            ? `Marked ${athleteName}'s submission as reviewed with feedback.`
            : `Marked ${athleteName}'s submission as reviewed.`
        );
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to review the assignment submission.");
      }
      return;
    }

    setCoachPreviewAssignments((current) =>
      current.map((assignment) => {
        if (assignment.id !== assignmentId) {
          return assignment;
        }

        const submissionSummaries = assignment.submissionSummaries.map((submission) =>
          submission.athleteId === athleteId
            ? {
                ...submission,
                status: "reviewed" as const,
                reviewedAt: new Date().toISOString(),
                coachReviewNote: coachReviewNote?.trim() ? coachReviewNote.trim() : undefined,
                submittedAt: submission.submittedAt ?? new Date().toISOString()
              }
            : submission
        );

        return {
          ...assignment,
          submissionSummaries,
          completedAthleteNames: submissionSummaries
            .filter((submission) => submission.status === "submitted" || submission.status === "reviewed")
            .map((submission) => submission.athleteName)
        };
      })
    );
    setStatusMessage(`Marked ${athleteName}'s submission as reviewed.`);
  }

  async function handleBulkReviewCoachAssignmentSubmissions(
    assignmentId: string,
    submissions: Array<{ athleteId: string; athleteName: string }>,
    coachReviewNote?: string
  ): Promise<void> {
    const dedupedSubmissions = submissions.filter(
      (submission, index, current) =>
        current.findIndex((entry) => entry.athleteId === submission.athleteId) === index
    );

    if (!dedupedSubmissions.length) {
      setStatusMessage("No submitted athletes were available for bulk review.");
      return;
    }

    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before reviewing assignment submissions.");
        return;
      }

      try {
        const responses = await Promise.all(
          dedupedSubmissions.map((submission) =>
            apiClient.reviewCoachAssignmentSubmission(session.access_token, selectedClubId, assignmentId, {
              athleteId: submission.athleteId,
              coachReviewNote: coachReviewNote?.trim() ? coachReviewNote.trim() : undefined
            })
          )
        );
        const latestAssignment = responses[responses.length - 1]?.assignment;
        if (latestAssignment) {
          setCoachPreviewAssignments((current) =>
            current.map((assignment) => (assignment.id === assignmentId ? latestAssignment : assignment))
          );
        }
        setStatusMessage(
          `Reviewed ${dedupedSubmissions.length} submission${dedupedSubmissions.length === 1 ? "" : "s"}.`
        );
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to bulk review submissions.");
      }
      return;
    }

    setCoachPreviewAssignments((current) =>
      current.map((assignment) => {
        if (assignment.id !== assignmentId) {
          return assignment;
        }

        const reviewedAt = new Date().toISOString();
        const submissionIds = new Set(dedupedSubmissions.map((submission) => submission.athleteId));
        const submissionSummaries = assignment.submissionSummaries.map((submission) =>
          submissionIds.has(submission.athleteId)
            ? {
                ...submission,
                status: "reviewed" as const,
                reviewedAt,
                coachReviewNote: coachReviewNote?.trim() ? coachReviewNote.trim() : submission.coachReviewNote,
                submittedAt: submission.submittedAt ?? reviewedAt
              }
            : submission
        );

        return {
          ...assignment,
          submissionSummaries,
          completedAthleteNames: submissionSummaries
            .filter((submission) => submission.status === "submitted" || submission.status === "reviewed")
            .map((submission) => submission.athleteName)
        };
      })
    );
    setStatusMessage(
      `Reviewed ${dedupedSubmissions.length} submission${dedupedSubmissions.length === 1 ? "" : "s"}.`
    );
  }

  function handleToggleCoachInviteGroup(groupId: string): void {
    setCoachInviteGroupIds((current) =>
      current.includes(groupId) ? current.filter((currentGroupId) => currentGroupId !== groupId) : [...current, groupId]
    );
  }

  async function handleCreateCoachInvite(): Promise<void> {
    const athleteName = coachInviteName.trim();
    const contact = coachInviteContact.trim();
    if (!athleteName || !contact) {
      setStatusMessage("Add both a name and contact before sending an invite.");
      return;
    }

    if (!sampleVariantEnabled && !previewOverridesEnabled) {
      if (!session?.access_token || !selectedClubId) {
        setStatusMessage("Select a team before sending an invite.");
        return;
      }

      try {
        const response = await apiClient.createCoachInvite(session.access_token, selectedClubId, {
          athleteName,
          contact,
          groupIds: coachInviteGroupIds
        });
        setCoachPendingInvites((current) => [response.invite, ...current]);
        setCoachInviteName("");
        setCoachInviteContact("");
        setCoachInviteGroupIds([]);
        setTeamCoachActionMode(null);
        setStatusMessage(`Sent an invite to ${athleteName}.`);
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Unable to send the coach invite.");
      }
      return;
    }

    setCoachPendingInvites((current) => [
      {
        id: `preview-invite-${Date.now()}`,
        athleteName,
        contact,
        groupLabels: coachInviteGroupIds
          .map((groupId) => getGroupLabel(groupId, coachGroups))
          .filter((label): label is string => Boolean(label)),
        createdAt: new Date().toISOString()
      },
      ...current
    ]);
    setCoachInviteName("");
    setCoachInviteContact("");
    setCoachInviteGroupIds([]);
    setTeamCoachActionMode(null);
    setStatusMessage(`Sent an invite to ${athleteName}.`);
  }

    const currentPage = activeTab === "team"
          ? <TeamScreen activeUserId={activeUser?.id ?? null} recentActivities={dashboard?.recentActivities ?? []} clubs={clubs} myClubs={myClubs} selectedClubId={selectedClubId} selectedClub={selectedClub} isSelectedClubOwner={isSelectedClubOwner} clubName={clubName} clubDescription={clubDescription} clubCity={clubCity} onChangeClubName={setClubName} onChangeClubDescription={setClubDescription} onChangeClubCity={setClubCity} onSaveClub={() => { void handleCreateOrUpdateClub(); }} isClubSaving={isClubSaving} isLoading={isTeamLoading} clubEvents={clubEvents} clubMembers={clubMembers} eventAttendees={eventAttendees} myRsvpEventIds={myRsvpEventIds} onSelectClub={(club) => { setSelectedClubId(club.id); setClubName(club.name); setClubDescription(club.description); setClubCity(club.city); if (session?.access_token) void refreshTeamData(session.access_token, club.id); }} onBackToCoachTeams={() => { setSelectedClubId(null); setClubMembers([]); setClubEvents([]); setEventAttendees({}); setCoachAttendanceStatuses({}); setCoachAttendanceMetadata({}); setMyRsvpEventIds([]); }} onJoinClub={(clubId) => { void handleJoinClub(clubId); }} onLeaveOrDeleteClub={() => { void handleLeaveOrDeleteClub(); }} onTransferOwnership={(userId) => { void handleTransferOwnership(userId); }} onRemoveMember={(userId) => { void handleRemoveMember(userId); }} eventTitle={eventTitle} eventScheduledAt={eventScheduledAt} eventDistanceKm={eventDistanceKm} onChangeEventTitle={setEventTitle} onChangeEventScheduledAt={setEventScheduledAt} onChangeEventDistanceKm={setEventDistanceKm} onCreateEvent={() => { void handleCreateEvent(); }} isEventSaving={isEventSaving} onToggleRsvp={(eventId) => { void handleToggleRsvp(eventId); }} onDeleteEvent={(eventId) => { void handleDeleteEvent(eventId); }} discoverySearch={discoverySearch} discoveryCity={discoveryCity} discoveryWeeklyMileage={discoveryWeeklyMileage} discoverySkillBand={discoverySkillBand} discoverySort={discoverySort} onChangeDiscoverySearch={setDiscoverySearch} onChangeDiscoveryCity={setDiscoveryCity} onChangeDiscoveryWeeklyMileage={setDiscoveryWeeklyMileage} onChangeDiscoverySkillBand={setDiscoverySkillBand} onChangeDiscoverySort={setDiscoverySort} onApplyDiscovery={() => { void loadClubs(); }} onResetDiscovery={() => { void handleResetDiscoveryFilters(); }} coachModeEnabled={showCoachWorkspace} coachGroups={coachGroupOptions} coachRosterMembers={coachRosterMembers} filteredCoachRosterMembers={filteredCoachRosterMembers} coachRoleFilter={coachRoleFilter} coachGroupFilter={coachGroupFilter} coachGroupDraftName={coachGroupDraftName} coachGroupDraftParentId={coachGroupDraftParentId} onCycleCoachRoleFilter={handleCycleCoachRoleFilter} onCycleCoachGroupFilter={handleCycleCoachGroupFilter} onChangeCoachGroupDraftName={setCoachGroupDraftName} onCycleCoachGroupDraftParent={handleCycleCoachGroupDraftParent} onCreateCoachGroup={handleCreateCoachGroup} onResetCoachFilters={handleResetCoachFilters} onToggleMemberGroup={handleToggleMemberGroup} onChangeCoachMemberNotes={handleChangeCoachMemberNotes} onSaveCoachMemberNotes={(userId) => { void handleSaveCoachMemberNotes(userId); }} savingCoachNotesUserId={savingCoachNotesUserId} coachAttendanceStatuses={coachAttendanceStatuses} coachAttendanceMetadata={coachAttendanceMetadata} onCycleCoachAttendanceStatus={(eventId, userId) => { void handleCycleCoachAttendanceStatus(eventId, userId); }} onBulkSetCoachAttendanceStatus={(eventId, userIds, status) => { void handleBulkSetCoachAttendanceStatus(eventId, userIds, status); }} coachActionMode={teamCoachActionMode} onSelectCoachActionMode={setTeamCoachActionMode} onCloseCoachActionMenu={() => { setTeamCoachActionMode(null); }} coachInviteName={coachInviteName} coachInviteContact={coachInviteContact} coachInviteGroupIds={coachInviteGroupIds} coachPendingInvites={coachPendingInvites} coachPreviewAssignments={coachPreviewAssignments} routeSelection={teamRouteSelection} onChangeCoachInviteName={setCoachInviteName} onChangeCoachInviteContact={setCoachInviteContact} onToggleCoachInviteGroup={handleToggleCoachInviteGroup} onCreateCoachInvite={handleCreateCoachInvite} coachAssignmentTargetSelection={coachAssignmentTargetSelection} coachAssignmentExpandedSections={coachAssignmentExpandedSections} coachAssignmentTitle={coachAssignmentTitle} coachAssignmentDescription={coachAssignmentDescription} coachAssignmentDueAt={coachAssignmentDueAt} coachAssignmentType={coachAssignmentType} coachAssignmentKind={coachAssignmentKind} coachAssignmentExternalUrl={coachAssignmentExternalUrl} onToggleCoachAssignmentAll={handleToggleCoachAssignmentAll} onToggleCoachAssignmentGroup={handleToggleCoachAssignmentGroup} onToggleCoachAssignmentMember={handleToggleCoachAssignmentMember} onToggleCoachAssignmentExpandedSection={handleToggleCoachAssignmentExpandedSection} onOpenCoachAssignmentTargets={handleOpenCoachAssignmentTargets} onChangeCoachAssignmentTitle={setCoachAssignmentTitle} onChangeCoachAssignmentDescription={setCoachAssignmentDescription} onChangeCoachAssignmentDueAt={setCoachAssignmentDueAt} onCycleCoachAssignmentType={handleCycleCoachAssignmentType} onCycleCoachAssignmentKind={handleCycleCoachAssignmentKind} onChangeCoachAssignmentExternalUrl={setCoachAssignmentExternalUrl} onCreateCoachAssignment={handleCreateCoachAssignment} onOpenCoachAssignment={(assignmentId) => { setAssignmentRouteSelection({ coachAssignmentId: assignmentId, requestKey: Date.now() }); setActiveTab("assignments"); }} />
      : activeTab === "assignments"
        ? <AssignmentsScreen
          assignments={assignments}
          isLoading={isAthleteModulesLoading}
          assignmentNotes={assignmentNotes}
            assignmentUploadDrafts={Object.fromEntries(
              Object.entries(assignmentUploadDrafts).map(([assignmentId, upload]) => [
                assignmentId,
                upload ? { name: upload.name, mimeType: upload.mimeType, sizeBytes: upload.sizeBytes } : undefined
              ])
            )}
            submittingAssignmentId={submittingAssignmentId}
            onChangeNotes={(id, value) => setAssignmentNotes((current) => ({ ...current, [id]: value }))}
            onPickDocument={(id) => { void handlePickAssignmentDocument(id); }}
            onPickMedia={(id) => { void handlePickAssignmentMedia(id); }}
            onClearUpload={handleClearAssignmentUpload}
            onSubmit={(id) => { void handleSubmitAssignment(id); }}
            onAddActivity={(assignmentId, activityId) => { void handleAddAssignmentActivity(assignmentId, activityId); }}
            onRemoveActivity={(assignmentId, activityId) => { void handleRemoveAssignmentActivity(assignmentId, activityId); }}
            onBrowseTeams={() => { setActiveTab("team"); }}
            coachModeEnabled={showCoachWorkspace}
            isCoachComposerOpen={isCoachAssignmentComposerOpen}
            coachRosterMembers={coachRosterMembers}
            filteredCoachRosterMembers={filteredCoachRosterMembers}
            coachGroups={coachGroupOptions}
            coachAssignmentTargetSelection={coachAssignmentTargetSelection}
            coachAssignmentExpandedSections={coachAssignmentExpandedSections}
            coachAssignmentTitle={coachAssignmentTitle}
            coachAssignmentDescription={coachAssignmentDescription}
            coachAssignmentDueAt={coachAssignmentDueAt}
            coachAssignmentType={coachAssignmentType}
            coachAssignmentKind={coachAssignmentKind}
            coachAssignmentExternalUrl={coachAssignmentExternalUrl}
            coachPreviewAssignments={coachPreviewAssignments}
            routeSelection={assignmentRouteSelection}
            onToggleCoachAssignmentAll={handleToggleCoachAssignmentAll}
            onToggleCoachAssignmentGroup={handleToggleCoachAssignmentGroup}
            onToggleCoachAssignmentMember={handleToggleCoachAssignmentMember}
            onToggleCoachAssignmentExpandedSection={handleToggleCoachAssignmentExpandedSection}
            onOpenCoachAssignmentTargets={handleOpenCoachAssignmentTargets}
            onChangeCoachAssignmentTitle={setCoachAssignmentTitle}
            onChangeCoachAssignmentDescription={setCoachAssignmentDescription}
            onChangeCoachAssignmentDueAt={setCoachAssignmentDueAt}
            onCycleCoachAssignmentType={handleCycleCoachAssignmentType}
            onCycleCoachAssignmentKind={handleCycleCoachAssignmentKind}
            onChangeCoachAssignmentExternalUrl={setCoachAssignmentExternalUrl}
            onCreateCoachAssignment={handleCreateCoachAssignment}
            onReviewCoachSubmission={(assignmentId, athleteId, athleteName, coachReviewNote) => {
              void handleReviewCoachAssignmentSubmission(assignmentId, athleteId, athleteName, coachReviewNote);
            }}
            onBulkReviewCoachSubmissions={(assignmentId, submissions, coachReviewNote) => {
              void handleBulkReviewCoachAssignmentSubmissions(assignmentId, submissions, coachReviewNote);
            }}
            onOpenCoachAthlete={(athleteId) => {
              setTeamRouteSelection({ coachAthleteId: athleteId, requestKey: Date.now() });
              setActiveTab("team");
            }}
          />
      : activeTab === "chat"
        ? <ChatScreen activeUserId={activeUser?.id ?? null} myClubs={myClubs} newConversationTitle={newConversationTitle} newConversationType={newConversationType} newConversationClubId={newConversationClubId} onChangeNewConversationTitle={setNewConversationTitle} onChangeNewConversationType={setNewConversationType} onChangeNewConversationClubId={setNewConversationClubId} directorySearch={directorySearch} onChangeDirectorySearch={setDirectorySearch} onSearchDirectory={() => { void handleSearchDirectory(); }} directoryUsers={directoryUsers} selectedChatParticipantIds={selectedChatParticipantIds} onToggleParticipant={handleToggleChatParticipant} isDirectorySearching={isDirectorySearching} isConversationCreating={isConversationCreating} onCreateConversation={() => { void handleCreateConversation(); }} conversations={chatConversations} selectedConversationId={selectedConversationId} selectedConversation={selectedConversation} messages={chatMessages} chatDraft={chatDraft} isSending={isChatSending} typingParticipantNames={typingParticipantNames} reportDetails={reportDetails} reportingMessageId={reportingTargetId} isComposerOpen={isChatComposerOpen} isAttachmentOptionsOpen={isChatAttachmentOptionsOpen} chatAttachmentDraft={chatAttachmentDraft ? { name: chatAttachmentDraft.name, mimeType: chatAttachmentDraft.mimeType, sizeBytes: chatAttachmentDraft.sizeBytes } : undefined} onCloseComposer={() => { setIsChatComposerOpen(false); }} onBackToList={handleBackToConversationList} onSelectConversation={(conversationId) => { void handleSelectConversation(conversationId); }} onChangeChatDraft={handleChangeChatDraft} onSendMessage={() => { void handleSendChatMessage(); }} onToggleAttachmentOptions={() => { setIsChatAttachmentOptionsOpen((current) => !current); }} onPickAttachmentMedia={() => { void handlePickChatAttachmentMedia(); }} onPickAttachmentDocument={() => { void handlePickChatAttachmentDocument(); }} onClearAttachment={handleClearChatAttachment} onChangeReportDetails={setReportDetails} onReportMessage={(messageId) => { void handleCreateContentReport("chat_message", messageId, "Reported from direct message"); }} onBrowseTeams={() => { setActiveTab("team"); }} />
      : activeTab === "social"
        ? <SocialScreen activeUserId={activeUser?.id ?? null} posts={effectiveSocialPosts} content={socialContent} result={socialResult} tags={socialTags} visibility={socialVisibility} isPosting={isSocialPosting} reportDetails={reportDetails} reportingPostId={reportingTargetId} deletingPostId={deletingSocialPostId} isComposerOpen={isSocialComposerOpen} attachmentDraft={socialAttachmentDraft ? { name: socialAttachmentDraft.name, mimeType: socialAttachmentDraft.mimeType, sizeBytes: socialAttachmentDraft.sizeBytes } : undefined} likedPostIds={likedPostIds} savedPostIds={savedPostIds} repostedPostIds={repostedPostIds} expandedCommentPostIds={expandedCommentPostIds} socialCommentsByPost={socialCommentsByPost} socialCommentDrafts={socialCommentDrafts} onCloseComposer={() => { setIsSocialComposerOpen(false); }} onChangeContent={setSocialContent} onChangeResult={setSocialResult} onChangeTags={setSocialTags} onChangeVisibility={setSocialVisibility} onChangeReportDetails={setReportDetails} onPickAttachmentMedia={() => { void handlePickSocialAttachmentMedia(); }} onClearAttachment={() => { setSocialAttachmentDraft(undefined); }} onToggleLike={handleTogglePostLike} onToggleSave={handleTogglePostSave} onToggleRepost={handleTogglePostRepost} onToggleComments={handleTogglePostComments} onChangeCommentDraft={(postId, value) => { setSocialCommentDrafts((current) => ({ ...current, [postId]: value })); }} onAddComment={handleAddPostComment} onDeletePost={(postId) => { void handleDeleteSocialPost(postId); }} onSubmit={() => { void handleCreateSocialPost(); }} onReportPost={(postId) => { void handleCreateContentReport("social_post", postId, "Reported from social feed"); }} />
        : activeTab === "recruiting"
          ? <RecruitingScreen programs={recruitingPrograms} bookmarkCount={dashboard?.recruitingBookmarkCount ?? 0} coachVerification={effectiveCoachVerification} coachModeEnabled={showCoachWorkspace} editingProgramId={editingRecruitingProgramId} programSchoolName={programSchoolName} programLevel={programLevel} programDivision={programDivision} programCity={programCity} programState={programState} programConference={programConference} programWebsite={programWebsite} programCoachContactName={programCoachContactName} programCoachContactEmail={programCoachContactEmail} programAdmissionsContactEmail={programAdmissionsContactEmail} programCrossCountryFocus={programCrossCountryFocus} programCultureNote={programCultureNote} programRosterSize={programRosterSize} programStandardsText={programStandardsText} reviewSubmittingProgramId={reviewSubmittingProgramId} claimingProgramId={claimingRecruitingProgramId} claimingMemberId={claimingProgramMemberId} savingMemberId={savingProgramMemberId} personalBests={effectivePersonalBests} programsQuery={recruitingProgramsQuery} isProgramsLoading={isRecruitingProgramsLoading} onChangeProgramSchoolName={setProgramSchoolName} onChangeProgramLevel={setProgramLevel} onChangeProgramDivision={setProgramDivision} onChangeProgramCity={setProgramCity} onChangeProgramState={setProgramState} onChangeProgramConference={setProgramConference} onChangeProgramWebsite={setProgramWebsite} onChangeProgramCoachContactName={setProgramCoachContactName} onChangeProgramCoachContactEmail={setProgramCoachContactEmail} onChangeProgramAdmissionsContactEmail={setProgramAdmissionsContactEmail} onChangeProgramCrossCountryFocus={setProgramCrossCountryFocus} onChangeProgramCultureNote={setProgramCultureNote} onChangeProgramRosterSize={setProgramRosterSize} onChangeProgramStandardsText={setProgramStandardsText} onSelectProgramForEdit={loadRecruitingProgramDraft} onCancelEditingProgram={resetRecruitingProgramDraft} onCreateProgram={() => { void handleCreateRecruitingProgram(); }} onClaimProgram={(programId) => { void handleClaimRecruitingProgram(programId); }} isProgramSaving={isRecruitingProgramSaving} onToggleBookmark={(id) => { void handleToggleRecruitingBookmark(id); }} onSubmitReview={(programId, input) => { void handleCreateRecruitingReview(programId, input); }} onClaimMember={(memberId) => { void handleClaimRecruitingMember(memberId); }} onSaveMemberProfile={(memberId, input) => { void handleSaveRecruitingMemberProfile(memberId, input); }} onChangeProgramsQuery={setRecruitingProgramsQuery} onStartConversation={(userId, displayName) => { void handleStartRecruitingConversation(userId, displayName); }} onReportReview={(reviewId) => { void handleCreateContentReport("program_review", reviewId, "Reported from program review"); }} />
          : activeTab === "deals"
            ? <DealsScreen coachModeEnabled={showCoachWorkspace} opportunities={brandDealOpportunities} dealPitches={dealPitches} dealProofNotes={dealProofNotes} applyingDealId={applyingDealId} respondingApplicationId={respondingApplicationId} proofSubmittingApplicationId={proofSubmittingApplicationId} nilPartnerVerification={effectiveNilPartnerVerification} organizerApplications={effectiveOrganizerApplications} coachNilOversight={coachNilOversight} reviewingApplicationId={reviewingApplicationId} organizerBrandName={organizerBrandName} organizerCampaignTitle={organizerCampaignTitle} organizerDealSummary={organizerDealSummary} organizerDealCompensation={organizerDealCompensation} organizerDealDeliverables={organizerDealDeliverables} organizerDealLocationType={organizerDealLocationType} organizerDealSportFocus={organizerDealSportFocus} organizerDealAcceptedRoles={organizerDealAcceptedRoles} organizerDealComplianceNotes={organizerDealComplianceNotes} organizerDealTermsVersion={organizerDealTermsVersion} organizerDealDisclosureRequired={organizerDealDisclosureRequired} organizerDealDeadline={organizerDealDeadline} isOrganizerDealSaving={isOrganizerDealSaving} reportDetails={reportDetails} reportingTargetId={reportingTargetId} onChangeDealPitch={(opportunityId, value) => { setDealPitches((current) => ({ ...current, [opportunityId]: value })); }} onChangeDealProofNote={(opportunityId, value) => { setDealProofNotes((current) => ({ ...current, [opportunityId]: value })); }} onApply={(opportunityId) => { void handleApplyToBrandDeal(opportunityId); }} onRespondToApplication={(applicationId, status) => { void handleRespondToBrandDealApplication(applicationId, status); }} onSubmitDealProof={(opportunityId, applicationId) => { void handleSubmitBrandDealProof(opportunityId, applicationId); }} onChangeOrganizerBrandName={setOrganizerBrandName} onChangeOrganizerCampaignTitle={setOrganizerCampaignTitle} onChangeOrganizerDealSummary={setOrganizerDealSummary} onChangeOrganizerDealCompensation={setOrganizerDealCompensation} onChangeOrganizerDealDeliverables={setOrganizerDealDeliverables} onChangeOrganizerDealLocationType={setOrganizerDealLocationType} onChangeOrganizerDealSportFocus={setOrganizerDealSportFocus} onChangeOrganizerDealAcceptedRoles={setOrganizerDealAcceptedRoles} onChangeOrganizerDealComplianceNotes={setOrganizerDealComplianceNotes} onChangeOrganizerDealTermsVersion={setOrganizerDealTermsVersion} onToggleOrganizerDealDisclosureRequired={() => { setOrganizerDealDisclosureRequired((current) => !current); }} onChangeOrganizerDealDeadline={setOrganizerDealDeadline} onChangeReportDetails={setReportDetails} onCreateOrganizerOpportunity={() => { void handleCreateOrganizerBrandDeal(); }} onReviewApplication={(applicationId, status) => { void handleReviewBrandDealApplication(applicationId, status); }} onOpenApplicationConversation={(applicationId) => { void handleOpenNilApplicationConversation(applicationId); }} onReportApplication={(applicationId) => { void handleCreateContentReport("brand_deal_application", applicationId, "Reported from NIL application review"); }} />
            : activeTab === "admin"
              ? <AdminScreen nilEnabled={nilEnabled} isAdminAccount={isAdminUser} activeUserId={activeUser?.id ?? null} adminReviewKeyInput={adminReviewKeyInput} adminReviewNotes={adminReviewNotes} adminUserSearch={adminUserSearch} adminAuditSearch={adminAuditSearch} adminProgramMemberSearch={adminProgramMemberSearch} adminAuditActionFilter={adminAuditActionFilter} adminAuditTargetTypeFilter={adminAuditTargetTypeFilter} adminAuditAccessModeFilter={adminAuditAccessModeFilter} adminUsers={effectiveAdminUsers} adminAuditEntries={effectiveAdminAuditEntries} pendingCoachVerifications={effectivePendingCoachVerifications} pendingNilPartnerVerifications={effectivePendingNilPartnerVerifications} contentReports={effectiveContentReports} programMemberCandidates={programMemberCandidates} reviewingAdminUserId={reviewingAdminUserId} reviewingCoachUserId={reviewingCoachUserId} reviewingNilPartnerUserId={reviewingNilPartnerUserId} reviewingReportId={reviewingReportId} isAdminReviewLoading={isAdminReviewLoading} isAdminUsersLoading={isAdminUsersLoading} isAdminProgramMembersLoading={isAdminProgramMembersLoading} isAdminAuditExporting={isAdminAuditExporting} mergingProgramMemberCandidateId={mergingProgramMemberCandidateId} isAdminDealSaving={isAdminDealSaving} brandDealOpportunities={brandDealOpportunities} adminBrandName={adminBrandName} adminCampaignTitle={adminCampaignTitle} adminDealSummary={adminDealSummary} adminDealCompensation={adminDealCompensation} adminDealDeliverables={adminDealDeliverables} adminDealLocationType={adminDealLocationType} adminDealSportFocus={adminDealSportFocus} adminDealDeadline={adminDealDeadline} adminVerifiedOrganization={adminVerifiedOrganization} onChangeAdminReviewKeyInput={setAdminReviewKeyInput} onChangeAdminReviewNotes={setAdminReviewNotes} onChangeAdminUserSearch={setAdminUserSearch} onChangeAdminAuditSearch={setAdminAuditSearch} onChangeAdminProgramMemberSearch={setAdminProgramMemberSearch} onChangeAdminAuditActionFilter={setAdminAuditActionFilter} onChangeAdminAuditTargetTypeFilter={setAdminAuditTargetTypeFilter} onChangeAdminAuditAccessModeFilter={setAdminAuditAccessModeFilter} onLoadAdminUsers={() => { void handleLoadAdminUsers(); }} onLoadAdminAuditEntries={() => { void handleLoadAdminAuditEntries(); }} onExportAdminAuditEntries={() => { void handleExportAdminAuditEntries(); }} onSetAdminUserStatus={(userId, isAdmin) => { void handleSetAdminUserStatus(userId, isAdmin); }} onLoadProgramMemberCandidates={() => { void handleLoadProgramMemberCandidates(); }} onMergeProgramMembers={(targetMemberId, sourceMemberId, candidateId) => { void handleMergeProgramMembers(targetMemberId, sourceMemberId, candidateId); }} onLoadPendingCoachVerifications={() => { void handleLoadPendingCoachVerifications(); }} onReviewCoachVerification={(userId, reviewStatus) => { void handleReviewCoachVerification(userId, reviewStatus); }} onLoadPendingNilPartnerVerifications={() => { void handleLoadPendingNilPartnerVerifications(); }} onReviewNilPartnerVerification={(userId, reviewStatus) => { void handleReviewNilPartnerVerification(userId, reviewStatus); }} onLoadContentReports={() => { void handleLoadContentReports(); }} onReviewContentReport={(reportId, status) => { void handleReviewContentReport(reportId, status); }} onChangeAdminBrandName={setAdminBrandName} onChangeAdminCampaignTitle={setAdminCampaignTitle} onChangeAdminDealSummary={setAdminDealSummary} onChangeAdminDealCompensation={setAdminDealCompensation} onChangeAdminDealDeliverables={setAdminDealDeliverables} onChangeAdminDealLocationType={setAdminDealLocationType} onChangeAdminDealSportFocus={setAdminDealSportFocus} onChangeAdminDealDeadline={setAdminDealDeadline} onChangeAdminVerifiedOrganization={setAdminVerifiedOrganization} onCreateBrandDealOpportunity={() => { void handleCreateAdminBrandDeal(); }} />
              : activeTab === "dev"
              ? renderDevOptionsScreen()
              : activeTab === "profile"
                ? <ProfileScreen activeUser={activeUser} showAthleteSections={athleteViewEnabled} showCoachSections={showCoachSections} showNilPartnerSections={showNilPartnerSections && nilEnabled} showOperationalPanels={showOperationalPanels} displayName={displayName} homeCity={homeCity} shareOnlineStatus={shareOnlineStatus} weeklyMileageTarget={weeklyMileageTarget} onChangeDisplayName={setDisplayName} onChangeHomeCity={setHomeCity} onToggleShareOnlineStatus={() => { setShareOnlineStatus((current) => !current); }} onChangeWeeklyMileageTarget={setWeeklyMileageTarget} onSaveProfile={() => { void handleSaveProfile(); }} isProfileSaving={isProfileSaving} providerAccount={stravaProviderAccount} apiBaseUrl={mobileConfig.apiBaseUrl} statusMessage={statusMessage} notificationSummary={notificationSummary} onConnectStrava={handleConnectStrava} onSyncStrava={() => { void handleSyncStrava(); }} isSyncing={isSyncing} coachVerification={effectiveCoachVerification} coachOrganizationName={coachOrganizationName} coachVerificationLevel={coachVerificationLevel} coachTitle={coachTitle} coachVerificationNotes={coachVerificationNotes} onChangeCoachOrganizationName={setCoachOrganizationName} onChangeCoachVerificationLevel={setCoachVerificationLevel} onChangeCoachTitle={setCoachTitle} onChangeCoachVerificationNotes={setCoachVerificationNotes} onSubmitCoachVerificationRequest={() => { void handleRequestCoachVerification(); }} isCoachVerificationSaving={isCoachVerificationSaving} nilPartnerVerification={effectiveNilPartnerVerification} nilOrganizationName={nilOrganizationName} nilTitle={nilTitle} nilWebsite={nilWebsite} nilNotes={nilNotes} onChangeNilOrganizationName={setNilOrganizationName} onChangeNilTitle={setNilTitle} onChangeNilWebsite={setNilWebsite} onChangeNilNotes={setNilNotes} onSubmitNilPartnerVerificationRequest={() => { void handleRequestNilPartnerVerification(); }} isNilPartnerVerificationSaving={isNilPartnerVerificationSaving} myContentReports={effectiveMyContentReports} personalBests={effectivePersonalBests} pendingPersonalBestReviews={effectivePendingPersonalBestReviews} reviewingPersonalBestId={reviewingPersonalBestId} onReviewPersonalBest={(id, status) => { void handleReviewPersonalBest(id, status); }} personalBestEventName={personalBestEventName} personalBestMark={personalBestMark} personalBestSeason={personalBestSeason} personalBestSourceNote={personalBestSourceNote} onChangePersonalBestEventName={setPersonalBestEventName} onChangePersonalBestMark={setPersonalBestMark} onChangePersonalBestSeason={setPersonalBestSeason} onChangePersonalBestSourceNote={setPersonalBestSourceNote} onSubmitPersonalBest={() => { void handleCreatePersonalBest(); }} isPersonalBestSaving={isPersonalBestSaving} onSignOut={() => { void handleSignOut(); }} />
              : <DashboardScreen activeUser={activeUser} dashboard={dashboard} assignments={assignments} statusMessage={statusMessage} sampleModeEnabled={sampleVariantEnabled} coachModeEnabled={showCoachWorkspace} selectedClub={selectedClub} myClubs={myClubs} clubMembers={clubMembers} clubEvents={clubEvents} coachGroups={coachGroupOptions} coachPreviewAssignments={coachPreviewAssignments} coachPendingInvites={coachPendingInvites} coachInboxEntries={coachInboxEntries} nilEnabled={nilEnabled} onConnectStrava={handleConnectStrava} onSyncStrava={() => { void handleSyncStrava(); }} onOpenAssignments={() => { setActiveTab("assignments"); }} onOpenTeamHub={() => { setActiveTab("team"); }} onOpenChat={() => { setActiveTab("chat"); }} onOpenSocial={() => { setActiveTab("social"); }} onOpenRecruiting={() => { setActiveTab("recruiting"); }} onOpenNil={() => { setActiveTab("deals"); }} onOpenInbox={() => { setIsInboxOpen(true); }} onOpenSampleGuide={() => { setIsSampleGuideOpen(true); }} onResetSampleWorkspace={() => { if (activeUser) { hydrateSampleWorkspace(activeUser); } }} isSyncing={isSyncing} isLoading={isAthleteModulesLoading} />;

  return (
    <MobileRuntimeConfigContext.Provider value={runtimeConfig}>
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="light-content" />
      {isSessionLoading ? (
        <View style={styles.centeredShell}>
          <Text style={styles.title}>Loading your athlete workspace...</Text>
          <StatusPanel title="Status" body={statusMessage} />
        </View>
      ) : !session || !activeUser ? (
        <AuthScreen authMode={authMode} email={email} password={password} confirmPassword={confirmPassword} isAuthLoading={isAuthLoading} statusMessage={statusMessage} apiBaseUrl={mobileConfig.apiBaseUrl} onChangeAuthMode={setAuthMode} onChangeEmail={setEmail} onChangePassword={setPassword} onChangeConfirmPassword={setConfirmPassword} onSubmit={() => { void handleSubmitAuth(); }} />
      ) : (
        <View style={styles.appShell}>
          <AppShellHeader
            title={currentShellCopy.title}
            subtitle={currentShellCopy.subtitle}
            contextLabel={currentShellContextLabel}
            onOpenMenu={() => {
              setIsExtrasMenuOpen(true);
            }}
            utilityActionIcon={runtimeConfig.supportsDevTools ? "options-outline" : undefined}
            utilityActionLabel={runtimeConfig.supportsDevTools ? "Open dev options" : undefined}
            onPressUtilityAction={
              runtimeConfig.supportsDevTools
                ? () => {
                    setIsDevOptionsOpen(true);
                  }
                : undefined
            }
            rightActionIcon={headerAction?.icon}
            rightActionLabel={headerAction?.label}
            rightActionBadgeCount={headerAction?.badgeCount}
            onPressRightAction={headerAction?.onPress}
          />
          {currentPage}
          <Modal
            animationType="slide"
            transparent
            visible={isInboxOpen}
            onRequestClose={() => {
              setIsInboxOpen(false);
            }}
          >
            <View style={styles.inboxOverlay}>
              <Pressable
                onPress={() => {
                  setIsInboxOpen(false);
                }}
                style={styles.inboxDismissArea}
              />
              <View style={styles.inboxSheet}>
                <View style={styles.inboxHeader}>
                  <View style={styles.inboxHeaderCopy}>
                    <Text style={styles.inboxTitle}>Inbox</Text>
                    <Text style={styles.inboxSubtitle}>
                      {inboxEntries.length ? "Open the item you want to handle next." : "You're caught up right now."}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Close inbox"
                    accessibilityRole="button"
                    onPress={() => {
                      setIsInboxOpen(false);
                    }}
                    style={styles.inboxCloseButton}
                  >
                    <Text style={styles.inboxCloseLabel}>Close</Text>
                  </Pressable>
                </View>
                {inboxEntries.length ? (
                  <ScrollView contentContainerStyle={styles.inboxList}>
                    {inboxEntries.map((entry) => (
                      <Pressable
                        key={entry.id}
                        accessibilityRole="button"
                        onPress={() => {
                          setIsInboxOpen(false);
                          if (entry.onOpen) {
                            entry.onOpen();
                          } else {
                            setActiveTab(entry.tab);
                          }
                        }}
                        style={({ pressed }) => [styles.inboxCard, pressed ? styles.inboxCardPressed : null]}
                      >
                        <Text style={styles.inboxCardTitle}>{entry.title}</Text>
                        <Text style={styles.inboxCardDetail}>{entry.detail}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <View style={styles.inboxEmptyState}>
                    <Text style={styles.inboxEmptyTitle}>No pending updates</Text>
                    <Text style={styles.inboxEmptyDetail}>
                      New chats, assignments, invites, and review updates will appear here.
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Modal>
          <Modal
            animationType="slide"
            transparent
            visible={isDevOptionsOpen}
            onRequestClose={() => {
              setIsDevOptionsOpen(false);
            }}
          >
            <View style={styles.inboxOverlay}>
              <Pressable
                onPress={() => {
                  setIsDevOptionsOpen(false);
                }}
                style={styles.inboxDismissArea}
              />
              <View style={styles.inboxSheet}>
                <View style={styles.inboxHeader}>
                  <View style={styles.inboxHeaderCopy}>
                    <Text style={styles.inboxTitle}>Dev Options</Text>
                    <Text style={styles.inboxSubtitle}>
                      Switch runtime presentation and role behavior without leaving the current session.
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Close dev options"
                    accessibilityRole="button"
                    onPress={() => {
                      setIsDevOptionsOpen(false);
                    }}
                    style={styles.inboxCloseButton}
                  >
                    <Text style={styles.inboxCloseLabel}>Close</Text>
                  </Pressable>
                </View>
                {renderDevOptionsScreen()}
              </View>
            </View>
          </Modal>
          <Modal
            animationType="slide"
            transparent
            visible={isSampleGuideOpen}
            onRequestClose={() => {
              setIsSampleGuideOpen(false);
            }}
          >
            <View style={styles.inboxOverlay}>
              <Pressable
                onPress={() => {
                  setIsSampleGuideOpen(false);
                }}
                style={styles.inboxDismissArea}
              />
              <View style={styles.inboxSheet}>
                <View style={styles.inboxHeader}>
                  <View style={styles.inboxHeaderCopy}>
                    <Text style={styles.inboxTitle}>Guided Demo</Text>
                    <Text style={styles.inboxSubtitle}>Jump through the sample experience feature by feature.</Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Close guided demo"
                    accessibilityRole="button"
                    onPress={() => {
                      setIsSampleGuideOpen(false);
                    }}
                    style={styles.inboxCloseButton}
                  >
                    <Text style={styles.inboxCloseLabel}>Close</Text>
                  </Pressable>
                </View>
                <ScrollView contentContainerStyle={styles.inboxList}>
                  {sampleGuideEntries.map((entry) => (
                    <Pressable
                      key={entry.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setIsSampleGuideOpen(false);
                        setActiveTab(entry.tab);
                      }}
                      style={({ pressed }) => [styles.inboxCard, pressed ? styles.inboxCardPressed : null]}
                    >
                      <Text style={styles.inboxCardTitle}>{entry.title}</Text>
                      <Text style={styles.inboxCardDetail}>{entry.detail}</Text>
                    </Pressable>
                  ))}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (activeUser) {
                        hydrateSampleWorkspace(activeUser);
                      }
                      setIsSampleGuideOpen(false);
                      setActiveTab("dashboard");
                    }}
                    style={({ pressed }) => [styles.sampleGuideResetCard, pressed ? styles.inboxCardPressed : null]}
                  >
                    <Text style={styles.inboxCardTitle}>Reset Sample Workspace</Text>
                    <Text style={styles.inboxCardDetail}>
                      Restore the built-in team, assignments, posts, chats, NIL, and admin queues.
                    </Text>
                  </Pressable>
                </ScrollView>
              </View>
            </View>
          </Modal>
          <ExtrasMenu
            activeTab={activeTab}
            items={extrasMenuItems}
            onClose={() => {
              setIsExtrasMenuOpen(false);
            }}
            onSelect={(tab) => {
              setActiveTab(tab);
            }}
            visible={isExtrasMenuOpen}
          />
          <BottomNav
            activeTab={activeTab}
            coachModeEnabled={showCoachWorkspace}
            badgeCounts={{
              dashboard: !showCoachWorkspace ? athleteDashboardBadgeCount : 0,
              assignments: showCoachWorkspace ? coachAssignmentsBadgeCount : 0,
              chat: dashboard?.unreadChatCount ?? 0,
              recruiting: !showCoachWorkspace ? recruitingBadgeCount : 0,
              deals: dealsBadgeCount,
              profile: profileBadgeCount
            }}
            onChangeTab={(tab) => {
              setActiveTab(tab);
              setIsExtrasMenuOpen(false);
            }}
          />
        </View>
      )}
    </SafeAreaView>
    </MobileRuntimeConfigContext.Provider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0F172A" },
  appShell: { flex: 1 },
  centeredShell: { flex: 1, gap: 20, justifyContent: "center", padding: 20 },
  title: { color: "#F8FAFC", fontSize: 30, fontWeight: "800", lineHeight: 36 },
  inboxOverlay: {
    backgroundColor: "rgba(2, 6, 23, 0.65)",
    flex: 1,
    justifyContent: "flex-end"
  },
  inboxDismissArea: {
    flex: 1
  },
  inboxSheet: {
    backgroundColor: "#0B1220",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 16,
    maxHeight: "72%",
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 20
  },
  inboxHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  inboxHeaderCopy: {
    flex: 1,
    gap: 4
  },
  inboxTitle: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "800"
  },
  inboxSubtitle: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18
  },
  inboxCloseButton: {
    backgroundColor: "#111827",
    borderColor: "#233047",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  inboxCloseLabel: {
    color: "#E2E8F0",
    fontSize: 13,
    fontWeight: "700"
  },
  inboxList: {
    gap: 12,
    paddingBottom: 8
  },
  inboxCard: {
    backgroundColor: "#111827",
    borderColor: "#1E293B",
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
    padding: 16
  },
  inboxCardPressed: {
    opacity: 0.9
  },
  inboxCardTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  inboxCardDetail: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19
  },
  inboxEmptyState: {
    alignItems: "flex-start",
    backgroundColor: "#111827",
    borderColor: "#1E293B",
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    padding: 18
  },
  inboxEmptyTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  inboxEmptyDetail: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19
  },
  sampleGuideResetCard: {
    backgroundColor: "#132033",
    borderColor: "#28415F",
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
    padding: 16
  }
});
