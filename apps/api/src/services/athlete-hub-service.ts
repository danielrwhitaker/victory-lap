import type { Prisma } from "@prisma/client";
import type {
  AssignmentKind,
  AssignmentStatus,
  AssignmentUpload,
  AthleteDashboard,
  AthleteVitals,
  ChatMessageAttachment,
  ChatConversationSummary,
  ChatMessage,
  CoachAssignment,
  CoachVerification,
  MeetEvent,
  NormalizedActivity,
  PendingCoachVerificationReview,
  PendingPersonalBestReview,
  PreparedAssignmentUpload,
  PreparedChatAttachment,
  RecruitingProgram,
  RecruitingProgramCoach,
  RecruitingProgramEstimatedBand,
  RecruitingProgramsQuery,
  RecruitingProgramMember,
  RecruitingProgramReview,
  SocialPost,
  UploadKind,
  VerifiedPersonalBest
} from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { toDomainActivity } from "../db/activity-mappers.js";
import { toDomainEvent } from "../db/mappers.js";
import { toDomainUser } from "../db/user-mappers.js";
import { buildProgramCanonicalKey, buildProgramSearchDocument, normalizeCatalogText } from "../lib/program-catalog.js";
import {
  calculateRecruitingProgramCompleteness,
  determineRecruitingContactLevel
} from "../lib/recruiting-program-completeness.js";
import { NotificationService } from "./notification-service.js";
import { realtimeService as sharedRealtimeService, RealtimeService } from "./realtime-service.js";
import { StorageService } from "./storage-service.js";

type VitalsInput = {
  capturedAt?: string;
  restingHeartRate?: number;
  maxHeartRate?: number;
  sleepHours?: number;
  hydrationLiters?: number;
  sorenessLevel: number;
  stressLevel: "low" | "moderate" | "high";
  injuryStatus: "healthy" | "monitoring" | "rehab";
};

type AssignmentSubmissionInput = {
  notes?: string;
  activityIds?: string[];
  uploads?: Array<{
    fileName: string;
    kind: UploadKind;
    mimeType?: string;
    sizeBytes?: number;
    storageBucket?: string;
    storageObjectPath?: string;
    fileUrl?: string;
  }>;
};

type PrepareAssignmentUploadInput = {
  fileName: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
};

type SocialPostInput = {
  clubId?: string;
  content: string;
  highlightedResult?: string;
  tags?: string[];
  visibility: "team" | "public" | "coaches";
};

type CoachVerificationRequestInput = {
  organizationName: string;
  level: "college" | "pro";
  title: string;
  notes?: string;
};

type PersonalBestInput = {
  eventName: string;
  mark: string;
  season?: string;
  sourceNote?: string;
};

type RecruitingProgramInput = {
  schoolName: string;
  level: "college" | "pro";
  division: RecruitingProgram["division"];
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
  standards: Array<{
    eventName: string;
    mark: string;
    category: "target" | "development" | "walk_on";
  }>;
};

type RecruitingProgramReviewInput = {
  rating: number;
  body: string;
  anonymous?: boolean;
};

type RecruitingProgramsListQuery = {
  search?: string;
  level?: Exclude<RecruitingProgramsQuery["level"], "all">;
  source?: Exclude<RecruitingProgramsQuery["source"], "all">;
  savedOnly?: boolean;
  sort?: RecruitingProgramsQuery["sort"];
  limit?: number;
};

type ProgramMemberProfileInput = {
  favoriteMovie?: string;
  favoriteAthlete?: string;
  personalNote?: string;
};

type PersonalBestVerificationInput = {
  status: "verified" | "rejected";
  sourceNote?: string;
};

type ChatMessageInput = {
  body?: string;
  attachments?: Array<{
    fileName: string;
    kind: UploadKind;
    mimeType?: string;
    sizeBytes?: number;
    storageBucket?: string;
    storageObjectPath?: string;
    fileUrl?: string;
  }>;
};

type CreateChatConversationInput = {
  title?: string;
  type: "team" | "recruiting";
  clubId?: string;
  participantUserIds: string[];
};

function mapVitals(
  vitals:
    | {
        id: string;
        userId: string;
        restingHeartRate: number | null;
        maxHeartRate: number | null;
        sleepHours: number | null;
        hydrationLiters: number | null;
        sorenessLevel: number;
        stressLevel: "low" | "moderate" | "high";
        injuryStatus: "healthy" | "monitoring" | "rehab";
        capturedAt: Date;
      }
    | null
): AthleteVitals | undefined {
  if (!vitals) {
    return undefined;
  }

  return {
    id: vitals.id,
    userId: vitals.userId,
    restingHeartRate: vitals.restingHeartRate ?? undefined,
    maxHeartRate: vitals.maxHeartRate ?? undefined,
    sleepHours: vitals.sleepHours ?? undefined,
    hydrationLiters: vitals.hydrationLiters ?? undefined,
    sorenessLevel: vitals.sorenessLevel,
    stressLevel: vitals.stressLevel,
    injuryStatus: vitals.injuryStatus,
    capturedAt: vitals.capturedAt.toISOString()
  };
}

function mapUpload(upload: {
  id: string;
  submissionId: string;
  athleteId: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  sizeBytes: number | null;
  kind: UploadKind;
  status: "uploaded" | "processing" | "reviewed";
  uploadedAt: Date;
}): AssignmentUpload {
  return {
    id: upload.id,
    submissionId: upload.submissionId,
    athleteId: upload.athleteId,
    fileName: upload.fileName,
    fileUrl: upload.fileUrl,
    mimeType: upload.mimeType ?? undefined,
    sizeBytes: upload.sizeBytes ?? undefined,
    kind: upload.kind,
    status: upload.status,
    uploadedAt: upload.uploadedAt.toISOString()
  };
}

function mapSocialPost(post: {
  id: string;
  authorId: string;
  content: string;
  highlightedResult: string | null;
  tags: string[];
  visibility: "team" | "public" | "coaches";
  likeCount: number;
  commentCount: number;
  createdAt: Date;
  author: {
    displayName: string;
  };
  club: {
    name: string;
  } | null;
}): SocialPost {
  return {
    id: post.id,
    authorId: post.authorId,
    authorName: post.author.displayName,
    teamName: post.club?.name ?? undefined,
    content: post.content,
    highlightedResult: post.highlightedResult ?? undefined,
    tags: post.tags,
    visibility: post.visibility,
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    createdAt: post.createdAt.toISOString()
  };
}

function normalizeMark(mark: string): number | null {
  const cleaned = mark.trim().replace(/[^\d:.]/g, "");
  if (!cleaned) {
    return null;
  }

  const parts = cleaned.split(":");
  if (parts.some((part) => !part)) {
    return null;
  }

  if (parts.length === 1) {
    const seconds = Number(parts[0]);
    return Number.isFinite(seconds) ? seconds : null;
  }

  let totalSeconds = 0;
  for (let index = 0; index < parts.length; index += 1) {
    const value = Number(parts[parts.length - 1 - index]);
    if (!Number.isFinite(value)) {
      return null;
    }
    totalSeconds += value * 60 ** index;
  }

  return totalSeconds;
}

function getMarkSourcePriority(sourceType?: string): number {
  switch (sourceType) {
    case "official_results":
      return 0;
    case "verified_program":
      return 1;
    case "manual":
      return 2;
    case "external_import":
      return 3;
    default:
      return 4;
  }
}

function coalesceProgramMemberMarks<T extends { eventName: string; mark: string; sourceType?: string | null }>(marks: T[]): T[] {
  const marksByEvent = new Map<string, T>();

  for (const mark of marks) {
    const existingMark = marksByEvent.get(mark.eventName);
    if (!existingMark) {
      marksByEvent.set(mark.eventName, mark);
      continue;
    }

    const existingPriority = getMarkSourcePriority(existingMark.sourceType ?? undefined);
    const nextPriority = getMarkSourcePriority(mark.sourceType ?? undefined);
    if (nextPriority < existingPriority) {
      marksByEvent.set(mark.eventName, mark);
      continue;
    }

    if (nextPriority === existingPriority) {
      const existingNormalized = normalizeMark(existingMark.mark);
      const nextNormalized = normalizeMark(mark.mark);
      if (
        nextNormalized !== null &&
        (existingNormalized === null || nextNormalized < existingNormalized)
      ) {
        marksByEvent.set(mark.eventName, mark);
      }
    }
  }

  return [...marksByEvent.values()];
}

function inferEventGroup(eventName: string): string {
  const normalized = eventName.trim().toLowerCase().replace(/,/g, "").replace(/\s+/g, " ");

  if (normalized.includes("xc") || normalized.includes("cross country") || normalized.includes("6k") || normalized.includes("8k") || normalized.includes("10k xc")) {
    return "Cross Country";
  }

  if (normalized.includes("steeple")) {
    return "Steeple";
  }

  if (
    normalized.includes("3000") ||
    normalized.includes("3200") ||
    normalized.includes("5000") ||
    normalized.includes("5k") ||
    normalized.includes("10000") ||
    normalized.includes("10k")
  ) {
    return "Distance";
  }

  if (
    normalized.includes("800") ||
    normalized.includes("1000") ||
    normalized.includes("1200") ||
    normalized.includes("1500") ||
    normalized.includes("mile")
  ) {
    return "Middle Distance";
  }

  return eventName;
}

function buildEstimatedBands(
  members: Array<{
    marks: Array<{
      eventName: string;
      mark: string;
      sourceType?: string | null;
    }>;
  }>
): RecruitingProgramEstimatedBand[] {
  const marksByEvent = new Map<string, Map<string, Array<{ mark: string; normalized: number }>>>();

  for (const member of members) {
    for (const mark of coalesceProgramMemberMarks(member.marks)) {
      const normalized = normalizeMark(mark.mark);
      if (normalized === null) {
        continue;
      }
      const eventGroup = inferEventGroup(mark.eventName);
      const sourceEvent = mark.eventName;
      const eventMarks = marksByEvent.get(eventGroup) ?? new Map<string, Array<{ mark: string; normalized: number }>>();
      const sourceMarks = eventMarks.get(sourceEvent) ?? [];
      sourceMarks.push({
        mark: mark.mark,
        normalized
      });
      eventMarks.set(sourceEvent, sourceMarks);
      marksByEvent.set(eventGroup, eventMarks);
    }
  }

  return [...marksByEvent.entries()]
    .map(([eventName, eventMarks]) => {
      const representativeEventEntry = [...eventMarks.entries()].sort((left, right) => {
        const sampleDelta = right[1].length - left[1].length;
        if (sampleDelta !== 0) {
          return sampleDelta;
        }
        return left[0].localeCompare(right[0]);
      })[0];
      const representativeSourceEvent = representativeEventEntry?.[0];
      const representativeMarks = representativeEventEntry?.[1] ?? [];
      const sortedMarks = [...representativeMarks].sort((left, right) => left.normalized - right.normalized);
      const medianIndex = Math.floor(sortedMarks.length / 2);
      const sourceEvents = [
        ...(representativeSourceEvent ? [representativeSourceEvent] : []),
        ...[...eventMarks.keys()]
          .filter((sourceEvent) => sourceEvent !== representativeSourceEvent)
          .sort((left, right) => left.localeCompare(right))
      ];
      return {
        eventName,
        topMark: sortedMarks[0]?.mark ?? "",
        medianMark: sortedMarks[medianIndex]?.mark ?? "",
        floorMark: sortedMarks[sortedMarks.length - 1]?.mark ?? "",
        sourceEvents,
        sampleSize: sortedMarks.length
      };
    })
    .filter((band) => band.topMark && band.medianMark && band.floorMark)
    .sort((left, right) => left.eventName.localeCompare(right.eventName));
}

function mapRecruitingReview(
  review: {
    id: string;
    rating: number;
    body: string;
    anonymous: boolean;
    createdAt: Date;
    authorUserId: string;
    author: {
      displayName: string;
    };
  },
  programMembers: Array<{
    claimedByUserId: string | null;
  }>,
  currentUserId: string
): RecruitingProgramReview {
  const verifiedClaim = programMembers.some((member) => member.claimedByUserId === review.authorUserId);
  const authorLabel = review.anonymous
    ? verifiedClaim
      ? "Verified teammate"
      : "Anonymous athlete"
    : review.author.displayName;

  return {
    id: review.id,
    authorUserId: review.authorUserId,
    authorLabel,
    rating: review.rating,
    body: review.body,
    anonymous: review.anonymous,
    verifiedClaim,
    createdAt: review.createdAt.toISOString(),
    isAuthoredByCurrentUser: review.authorUserId === currentUserId
  };
}

function mapProgramMember(member: {
  id: string;
  displayName: string;
  classYear: string | null;
  hometown: string | null;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember: boolean;
  claimedByUserId: string | null;
  favoriteMovie: string | null;
  favoriteAthlete: string | null;
  personalNote: string | null;
  claimedBy: {
    displayName: string;
  } | null;
  marks: Array<{
    id: string;
    eventName: string;
    mark: string;
    sourceType: string | null;
    sourceLabel: string | null;
    sourceUrl: string | null;
    importedAt: Date | null;
  }>;
}, currentUserId: string): RecruitingProgramMember {
  const marks = coalesceProgramMemberMarks(member.marks)
    .map((mark) => ({
      id: mark.id,
      eventName: mark.eventName,
      mark: mark.mark,
      sourceType: mark.sourceType ?? undefined,
      sourceLabel: mark.sourceLabel ?? undefined,
      sourceUrl: mark.sourceUrl ?? undefined,
      importedAt: mark.importedAt?.toISOString()
    }))
    .sort((left, right) => left.eventName.localeCompare(right.eventName));

  return {
    id: member.id,
    displayName: member.displayName,
    classYear: member.classYear ?? undefined,
    hometown: member.hometown ?? undefined,
    eventFocus: member.eventFocus,
    objectiveSummary: member.objectiveSummary,
    isCurrentMember: member.isCurrentMember,
    claimStatus:
      member.claimedByUserId === currentUserId
        ? "claimed_by_you"
        : member.claimedByUserId
          ? "claimed"
          : "unclaimed",
    claimedByUserId: member.claimedByUserId ?? undefined,
    claimedByName: member.claimedBy?.displayName ?? undefined,
    favoriteMovie: member.favoriteMovie ?? undefined,
    favoriteAthlete: member.favoriteAthlete ?? undefined,
    personalNote: member.personalNote ?? undefined,
    marks
  };
}

function buildFreshmanEntryBand(
  members: Array<{ classYear: string | null; marks: Array<{ eventName: string; mark: string; sourceType?: string | null }> }>
): string | undefined {
  const freshmanKeywords = ["fr", "freshman", "first-year", "1st-year"];
  const freshmanMembers = members.filter((member) => {
    const classYear = member.classYear?.toLowerCase();
    return classYear ? freshmanKeywords.some((keyword) => classYear.includes(keyword)) : false;
  });
  const sourceMembers = freshmanMembers.length ? freshmanMembers : members.filter((member) => member.marks.length);
  const bands = buildEstimatedBands(sourceMembers);

  if (!bands.length) {
    return undefined;
  }

  const preferredBand =
    bands.find((band) => band.eventName === "Middle Distance") ??
    bands.find((band) => band.eventName === "Distance") ??
    bands.find((band) => band.eventName === "Cross Country") ??
    bands[0];

  return preferredBand ? `${preferredBand.eventName}: ${preferredBand.topMark} to ${preferredBand.floorMark}` : undefined;
}

function hasKnownProgramIdentity(program: {
  city: string;
  state: string;
  website: string | null;
  coachContactEmail: string | null;
  admissionsContactEmail: string | null;
  admissionsContactUrl: string | null;
}): boolean {
  const normalizedCity = program.city.trim().toLowerCase();
  const normalizedState = program.state.trim().toLowerCase();
  return (
    (normalizedCity !== "" && normalizedCity !== "unknown") ||
    (normalizedState !== "" && normalizedState !== "unknown") ||
    Boolean(program.website) ||
    Boolean(program.coachContactEmail) ||
    Boolean(program.admissionsContactEmail) ||
    Boolean(program.admissionsContactUrl)
  );
}

function parseRecruitingProgramCoaches(value: Prisma.JsonValue | null): RecruitingProgramCoach[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .flatMap((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return [];
      }

      const coach = entry as Prisma.JsonObject;
      return [
        {
          name: typeof coach.name === "string" ? coach.name : "",
          title: typeof coach.title === "string" ? coach.title : undefined,
          email: typeof coach.email === "string" ? coach.email : undefined,
          phone: typeof coach.phone === "string" ? coach.phone : undefined
        }
      ];
    })
    .filter((coach) => coach.name);
}

function getRecruitingProgramDisplayKey(program: {
  schoolName: string;
  level: RecruitingProgram["level"];
  division: RecruitingProgram["division"];
  state: string;
}): string {
  return [
    normalizeCatalogText(program.schoolName),
    normalizeCatalogText(program.level),
    normalizeCatalogText(program.division),
    normalizeCatalogText(program.state)
  ].join(":");
}

function scoreRecruitingProgramCandidate(program: {
  catalogSource: string | null;
  sourceCoachId: string | null;
  verificationStatus: RecruitingProgram["verificationStatus"];
  standards: Array<unknown>;
  members: Array<{ isCurrentMember: boolean; claimedByUserId: string | null; marks: Array<{ sourceType: string | null }> }>;
  reviews: Array<unknown>;
  website: string | null;
  coachContactEmail: string | null;
  admissionsContactEmail: string | null;
  admissionsContactUrl: string | null;
}): number {
  const currentMemberCount = program.members.filter((member) => member.isCurrentMember).length;
  const officialResultCount = program.members.reduce(
    (total, member) => total + member.marks.filter((mark) => mark.sourceType === "official_results").length,
    0
  );
  const claimedMemberCount = program.members.filter((member) => member.claimedByUserId).length;
  const contactScore =
    (program.website ? 1 : 0) + (program.coachContactEmail ? 2 : 0) + (program.admissionsContactEmail || program.admissionsContactUrl ? 2 : 0);
  const sourceScore =
    program.sourceCoachId && program.verificationStatus === "verified"
      ? 1000
      : program.catalogSource === "official_sidearm" || program.catalogSource === "public_roster"
        ? 700
        : program.catalogSource === "ncaa_sponsorship_directory"
          ? 300
          : 0;

  return (
    sourceScore +
    program.standards.length * 50 +
    currentMemberCount * 10 +
    officialResultCount * 4 +
    claimedMemberCount * 15 +
    program.reviews.length * 5 +
    contactScore
  );
}

function mapRecruitingProgram(
  program: {
    id: string;
    schoolName: string;
    level: RecruitingProgram["level"];
    division: RecruitingProgram["division"];
    city: string;
    state: string;
    conference: string;
    website: string | null;
    coachContactName: string | null;
    coachContactEmail: string | null;
    coachStaffJson: Prisma.JsonValue | null;
    admissionsContactEmail: string | null;
    admissionsContactUrl: string | null;
    crossCountryFocus: string;
    cultureNote: string;
    rosterSize: number;
    verificationStatus: RecruitingProgram["verificationStatus"];
    sourceCoachId: string | null;
    sourceOrganization: string | null;
    catalogSource: string | null;
    sourceCoach: {
      displayName: string;
    } | null;
    club: {
      id: string;
      name: string;
    } | null;
    standards: Array<{
      id: string;
      eventName: string;
      mark: string;
      category: "target" | "development" | "walk_on";
    }>;
    bookmarks?: Array<{ id: string }>;
    members: Array<{
      id: string;
      displayName: string;
      classYear: string | null;
      hometown: string | null;
      eventFocus: string;
      objectiveSummary: string;
      isCurrentMember: boolean;
      claimedByUserId: string | null;
      favoriteMovie: string | null;
      favoriteAthlete: string | null;
      personalNote: string | null;
      claimedBy: {
        displayName: string;
      } | null;
    marks: Array<{
      id: string;
      eventName: string;
      mark: string;
      sourceType: string | null;
      sourceLabel: string | null;
      sourceUrl: string | null;
      importedAt: Date | null;
    }>;
  }>;
    reviews: Array<{
      id: string;
      rating: number;
      body: string;
      anonymous: boolean;
      createdAt: Date;
      authorUserId: string;
      author: {
        displayName: string;
      };
    }>;
  },
  currentUserId: string,
  options?: {
    currentUserIsVerifiedCoach?: boolean;
  }
): RecruitingProgram {
  const currentMembers = program.members.filter((member) => member.isCurrentMember);
  const members = program.members.map((member) => mapProgramMember(member, currentUserId));
  const coaches = parseRecruitingProgramCoaches(program.coachStaffJson);
  const estimatedBands = buildEstimatedBands(currentMembers);
  const freshmanEntryBand = buildFreshmanEntryBand(currentMembers);
  const standardsSource =
    program.verificationStatus === "verified" && program.sourceCoachId ? "verified_program" : "estimated_roster";
  const hasOfficialResults = program.members.some((member) =>
    member.marks.some((mark) => mark.sourceType === "official_results")
  );
  const hasKnownIdentity = hasKnownProgramIdentity(program);
  const verifiedReviewCount = program.reviews.filter((review) =>
    program.members.some((member) => member.claimedByUserId === review.authorUserId)
  ).length;
  const dataStatus: RecruitingProgram["compareMetrics"]["dataStatus"] =
    standardsSource === "verified_program"
      ? "verified_program"
      : hasOfficialResults
        ? "official_results"
        : hasKnownIdentity
          ? "identity_enriched"
          : "directory_only";
  const entryBandStatus: RecruitingProgram["compareMetrics"]["entryBandStatus"] = program.standards.length
    ? "verified"
    : freshmanEntryBand || estimatedBands.length
      ? "estimated"
      : "missing";
  const contactLevel = determineRecruitingContactLevel({
    website: program.website,
    coachContactEmail: program.coachContactEmail,
    admissionsContactEmail: program.admissionsContactEmail,
    admissionsContactUrl: program.admissionsContactUrl
  });
  const completeness = calculateRecruitingProgramCompleteness({
    dataStatus,
    entryBandStatus,
    contactLevel,
    currentMemberCount: currentMembers.length,
    reviewCount: program.reviews.length,
    verifiedReviewCount,
    claimedMemberCount: program.members.filter((member) => member.claimedByUserId).length,
    rosterSize: program.rosterSize,
    hasCrossCountryFocus: Boolean(program.crossCountryFocus.trim()),
    hasCultureNote: Boolean(program.cultureNote.trim())
  });

  return {
    id: program.id,
    schoolName: program.schoolName,
    level: program.level,
    division: program.division,
    city: program.city,
    state: program.state,
    conference: program.conference,
    contacts: {
      website: program.website ?? undefined,
      coachName: program.coachContactName ?? undefined,
      coachEmail: program.coachContactEmail ?? undefined,
      coaches: coaches.length
        ? coaches
        : program.coachContactName
          ? [{ name: program.coachContactName, email: program.coachContactEmail ?? undefined }]
          : undefined,
      admissionsEmail: program.admissionsContactEmail ?? undefined,
      admissionsUrl: program.admissionsContactUrl ?? undefined
    },
    crossCountryFocus: program.crossCountryFocus,
    cultureNote: program.cultureNote,
    rosterSize: program.rosterSize,
    verificationStatus: program.verificationStatus,
    providedByCoachName: program.sourceCoach?.displayName ?? undefined,
    providedByOrganization: program.sourceOrganization ?? undefined,
    editableByCoach: program.sourceCoachId === currentUserId,
    claimableByCoach: !program.sourceCoachId,
    linkedClubId: program.club?.id ?? undefined,
    linkedClubName: program.club?.name ?? undefined,
    standardsSource,
    standards: program.standards.map((standard) => ({
      id: standard.id,
      eventName: standard.eventName,
      mark: standard.mark,
      category: standard.category
    })),
    estimatedBands,
    compareMetrics: {
      freshmanEntryBand,
      sourceLabel:
        dataStatus === "verified_program"
          ? "Verified by program"
          : dataStatus === "official_results"
            ? "Estimated from official results"
            : dataStatus === "identity_enriched"
              ? "Directory + school profile"
              : "NCAA directory only",
      dataStatus,
      reviewCount: program.reviews.length,
      verifiedReviewCount,
      currentMemberCount: currentMembers.length,
      claimedMemberCount: program.members.filter((member) => member.claimedByUserId).length,
      entryBandStatus,
      contactLevel,
      completenessScore: completeness.score,
      completenessTier: completeness.tier,
      missingSignals: completeness.missingSignals
    },
    members,
    reviews: program.reviews.map((review) => mapRecruitingReview(review, program.members, currentUserId)),
    isBookmarked: Boolean(program.bookmarks?.length)
  };
}

function mapCoachVerification(verification: {
  id: string;
  userId: string;
  organizationName: string;
  level: "college" | "pro";
  title: string;
  status: "pending" | "verified" | "rejected";
  verifiedAt: Date | null;
  notes: string | null;
} | null): CoachVerification | undefined {
  if (!verification) {
    return undefined;
  }

  return {
    id: verification.id,
    userId: verification.userId,
    organizationName: verification.organizationName,
    level: verification.level,
    title: verification.title,
    status: verification.status,
    verifiedAt: verification.verifiedAt?.toISOString(),
    notes: verification.notes ?? undefined
  };
}

function mapPersonalBest(personalBest: {
  id: string;
  userId: string;
  eventName: string;
  mark: string;
  season: string | null;
  status: "pending" | "verified" | "rejected";
  sourceNote: string | null;
  updatedAt: Date;
  verifiedBy: {
    displayName: string;
  } | null;
}): VerifiedPersonalBest {
  return {
    id: personalBest.id,
    userId: personalBest.userId,
    eventName: personalBest.eventName,
    mark: personalBest.mark,
    season: personalBest.season ?? undefined,
    status: personalBest.status,
    verifiedByName: personalBest.verifiedBy?.displayName ?? undefined,
    sourceNote: personalBest.sourceNote ?? undefined,
    updatedAt: personalBest.updatedAt.toISOString()
  };
}

function mapPendingPersonalBestReview(personalBest: {
  id: string;
  eventName: string;
  mark: string;
  season: string | null;
  sourceNote: string | null;
  updatedAt: Date;
  athlete: {
    id: string;
    displayName: string;
  };
}): PendingPersonalBestReview {
  return {
    id: personalBest.id,
    athleteId: personalBest.athlete.id,
    athleteName: personalBest.athlete.displayName,
    eventName: personalBest.eventName,
    mark: personalBest.mark,
    season: personalBest.season ?? undefined,
    sourceNote: personalBest.sourceNote ?? undefined,
    updatedAt: personalBest.updatedAt.toISOString()
  };
}

function mapPendingCoachVerificationReview(verification: {
  userId: string;
  organizationName: string;
  level: "college" | "pro";
  title: string;
  notes: string | null;
  updatedAt: Date;
  user: {
    displayName: string;
    email: string;
  };
}): PendingCoachVerificationReview {
  return {
    userId: verification.userId,
    displayName: verification.user.displayName,
    email: verification.user.email,
    organizationName: verification.organizationName,
    level: verification.level,
    title: verification.title,
    notes: verification.notes ?? undefined,
    updatedAt: verification.updatedAt.toISOString()
  };
}

function mapChatMessagePreview(message: {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: Date;
  sender: {
    displayName: string;
  };
}): ChatMessage {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    senderName: message.sender.displayName,
    body: message.body,
    attachments: [],
    createdAt: message.createdAt.toISOString()
  };
}

function mapChatConversation(conversation: {
  id: string;
  title: string;
  type: "team" | "recruiting";
  clubId: string | null;
  nilApplicationId: string | null;
  updatedAt: Date;
  unreadCount: number;
  participants: Array<{
    role: "coach" | "athlete" | "recruit" | "partner";
    lastReadAt: Date;
    user: {
      id: string;
      displayName: string;
      shareOnlineStatus: boolean;
    };
  }>;
  messages: Array<{
    id: string;
    conversationId: string;
    senderId: string;
    body: string;
    createdAt: Date;
    sender: {
      displayName: string;
    };
  }>;
}, options?: { isUserOnline?: (userId: string) => boolean }): ChatConversationSummary {
  const latestMessage = conversation.messages[0];

  return {
    id: conversation.id,
    title: conversation.title,
    type: conversation.type,
    clubId: conversation.clubId ?? undefined,
    nilApplicationId: conversation.nilApplicationId ?? undefined,
    participants: conversation.participants.map((participant) => ({
      userId: participant.user.id,
      displayName: participant.user.displayName,
      role: participant.role,
      lastReadAt: participant.lastReadAt.toISOString(),
      onlineStatusVisible: participant.user.shareOnlineStatus,
      isOnline: participant.user.shareOnlineStatus ? options?.isUserOnline?.(participant.user.id) : undefined
    })),
    latestMessage: latestMessage ? mapChatMessagePreview(latestMessage) : undefined,
    unreadCount: conversation.unreadCount,
    updatedAt: (latestMessage?.createdAt ?? conversation.updatedAt).toISOString()
  };
}

export class AthleteHubService {
  constructor(
    private readonly notificationService = new NotificationService(),
    private readonly realtimeService: RealtimeService = sharedRealtimeService,
    private readonly storageService = new StorageService()
  ) {}

  async getDashboard(userId: string): Promise<AthleteDashboard> {
    const athlete = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!athlete) {
      throw new Error("Athlete not found.");
    }

    const clubIds = await this.getClubIdsForUser(userId);
    await this.syncTrainingAssignmentsForUser(userId, clubIds);
    const [
      vitals,
      activities,
      assignments,
      uploadQueueCount,
      recruitingBookmarkCount,
      nextEvent,
      unreadPosts,
      unreadChatCount,
      pendingPersonalBestCount,
      coachVerification,
      pendingTeamReviewCount
    ] =
      await Promise.all([
        prisma.athleteVitals.findUnique({
          where: { userId }
        }),
        prisma.activity.findMany({
          where: { userId },
          orderBy: { startedAt: "desc" },
          take: 5
        }),
        this.listAssignmentsForUser(userId),
        prisma.assignmentUpload.count({
          where: {
            athleteId: userId,
            status: {
              in: ["uploaded", "processing"]
            }
          }
        }),
        prisma.recruitingBookmark.count({
          where: { userId }
        }),
        this.findNextEvent(clubIds),
        prisma.socialPost.count({
          where: {
            OR: [
              { visibility: "public" },
              clubIds.length > 0 ? { clubId: { in: clubIds } } : { authorId: userId }
            ],
            createdAt: {
              gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7)
            }
          }
        }),
        this.getUnreadChatCount(userId),
        prisma.personalBest.count({
          where: {
            userId,
            status: "pending"
          }
        }),
        prisma.coachVerification.findUnique({
          where: { userId },
          select: {
            status: true
          }
        }),
        this.getPendingTeamReviewCount(userId)
      ]);

    return {
      athlete: toDomainUser(athlete),
      vitals: mapVitals(vitals),
      recentActivities: activities.map(toDomainActivity),
      activeAssignments: assignments.filter(
        (assignment) => assignment.status === "assigned" || assignment.status === "in_progress"
      ).length,
      uploadQueueCount,
      recruitingBookmarkCount,
      unreadSocialHighlights: unreadPosts,
      unreadChatCount,
      pendingPersonalBestCount,
      pendingTeamReviewCount,
      coachVerificationStatus: coachVerification?.status ?? undefined,
      nextEvent
    };
  }

  async getVitals(userId: string): Promise<AthleteVitals | undefined> {
    const vitals = await prisma.athleteVitals.findUnique({
      where: { userId }
    });

    return mapVitals(vitals);
  }

  async upsertVitals(userId: string, input: VitalsInput): Promise<AthleteVitals> {
    const capturedAt = input.capturedAt ? new Date(input.capturedAt) : new Date();
    const vitals = await prisma.athleteVitals.upsert({
      where: { userId },
      update: {
        restingHeartRate: input.restingHeartRate,
        maxHeartRate: input.maxHeartRate,
        sleepHours: input.sleepHours,
        hydrationLiters: input.hydrationLiters,
        sorenessLevel: input.sorenessLevel,
        stressLevel: input.stressLevel,
        injuryStatus: input.injuryStatus,
        capturedAt
      },
      create: {
        userId,
        restingHeartRate: input.restingHeartRate,
        maxHeartRate: input.maxHeartRate,
        sleepHours: input.sleepHours,
        hydrationLiters: input.hydrationLiters,
        sorenessLevel: input.sorenessLevel,
        stressLevel: input.stressLevel,
        injuryStatus: input.injuryStatus,
        capturedAt
      }
    });

    return mapVitals(vitals)!;
  }

  async listAssignmentsForUser(userId: string): Promise<CoachAssignment[]> {
    const clubIds = await this.getClubIdsForUser(userId);
    await this.syncTrainingAssignmentsForUser(userId, clubIds);

    const assignments = await prisma.coachAssignment.findMany({
      where: {
        clubId: {
          in: clubIds
        }
      },
        include: {
          submissions: {
            where: { athleteId: userId },
            include: {
              linkedActivities: {
                include: {
                  activity: true
                },
                orderBy: {
                  createdAt: "desc"
                }
              },
              excludedActivities: {
                select: {
                  activityId: true
                }
              },
              uploads: {
                orderBy: { uploadedAt: "desc" }
              }
            }
          }
      },
      orderBy: {
        dueAt: "asc"
      }
    });

    return Promise.all(assignments.map((assignment) => this.toAssignmentDomain(userId, assignment)));
  }

  async prepareAssignmentUpload(
    userId: string,
    assignmentId: string,
    input: PrepareAssignmentUploadInput
  ): Promise<PreparedAssignmentUpload> {
    const assignment = await prisma.coachAssignment.findUnique({
      where: { id: assignmentId },
      select: { clubId: true }
    });

    if (!assignment) {
      throw new Error("Assignment not found.");
    }

    await this.assertClubMembership(userId, assignment.clubId);

    return this.storageService.prepareAssignmentUpload({
      userId,
      assignmentId,
      fileName: input.fileName,
      kind: input.kind,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes
    });
  }

  async prepareChatAttachment(
    userId: string,
    conversationId: string,
    input: PrepareAssignmentUploadInput
  ): Promise<PreparedChatAttachment> {
    await this.assertConversationParticipant(userId, conversationId);

    return this.storageService.prepareChatAttachment({
      userId,
      conversationId,
      fileName: input.fileName,
      kind: input.kind,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes
    });
  }

  async submitAssignment(userId: string, assignmentId: string, input: AssignmentSubmissionInput): Promise<CoachAssignment> {
      const assignment = await prisma.coachAssignment.findUnique({
        where: { id: assignmentId },
        select: { clubId: true, kind: true, dueAt: true }
      });

    if (!assignment) {
      throw new Error("Assignment not found.");
    }

    await this.assertClubMembership(userId, assignment.clubId);

      const submission = await prisma.assignmentSubmission.upsert({
        where: {
          assignmentId_athleteId: {
            assignmentId,
            athleteId: userId
          }
        },
        update: {
          notes: input.notes,
          status: "in_progress"
        },
        create: {
          assignmentId,
          athleteId: userId,
          notes: input.notes,
          status: "in_progress"
        }
      });

      if (Array.isArray(input.activityIds)) {
        const activityIds = input.activityIds;
        const activities = activityIds.length
          ? await prisma.activity.findMany({
              where: {
                id: {
                  in: activityIds
                },
                userId
              }
            })
          : [];

        if (activities.length !== activityIds.length) {
          throw new Error("One or more selected activities could not be found.");
        }

        const { start, end } = this.getAssignmentActivityWindow(assignment.dueAt);
        const assignableActivities =
          assignment.kind === "training"
            ? await prisma.activity.findMany({
                where: {
                  userId,
                  sportType: {
                    in: ["run", "trail_run"]
                  },
                  startedAt: {
                    gte: start,
                    lt: end
                  }
                },
                select: {
                  id: true
                }
              })
            : [];
        const assignableActivityIds = new Set(assignableActivities.map((activity) => activity.id));

        if (
          assignment.kind === "training" &&
          activityIds.some((activityId) => !assignableActivityIds.has(activityId))
        ) {
          throw new Error("Selected activities must come from the assignment day.");
        }

        await prisma.assignmentSubmissionActivity.deleteMany({
          where: {
            submissionId: submission.id,
            activityId: {
              notIn: activityIds
            }
          }
        });

        if (activityIds.length) {
          await prisma.assignmentSubmissionActivity.createMany({
            data: activityIds.map((activityId) => ({
              submissionId: submission.id,
              activityId
            })),
            skipDuplicates: true
          });
        } else {
          await prisma.assignmentSubmissionActivity.deleteMany({
            where: {
              submissionId: submission.id
            }
          });
        }

        if (assignment.kind === "training") {
          const removedActivityIds = assignableActivities
            .map((activity) => activity.id)
            .filter((activityId) => !activityIds.includes(activityId));

          await prisma.assignmentSubmissionActivityExclusion.deleteMany({
            where: {
              submissionId: submission.id
            }
          });

          if (removedActivityIds.length) {
            await prisma.assignmentSubmissionActivityExclusion.createMany({
              data: removedActivityIds.map((activityId) => ({
                submissionId: submission.id,
                activityId
              })),
              skipDuplicates: true
            });
          }
        }
      }

      if (input.uploads?.length) {
        const validatedUploads = await Promise.all(
        input.uploads.map(async (upload) => {
          if (upload.storageBucket && upload.storageObjectPath) {
            return {
              fileName: upload.fileName,
              fileUrl: await this.storageService.validatePreparedUploadReference(userId, assignmentId, {
                storageBucket: upload.storageBucket,
                storageObjectPath: upload.storageObjectPath,
                kind: upload.kind,
                mimeType: upload.mimeType,
                sizeBytes: upload.sizeBytes
              }),
              mimeType: upload.mimeType,
              sizeBytes: upload.sizeBytes,
              kind: upload.kind
            };
          }

          if (upload.fileUrl) {
            return {
              fileName: upload.fileName,
              fileUrl: upload.fileUrl,
              mimeType: upload.mimeType,
              sizeBytes: upload.sizeBytes,
              kind: upload.kind
            };
          }

          throw new Error("Each assignment upload must include a verified storage reference.");
        })
      );

      await prisma.assignmentUpload.createMany({
        data: validatedUploads.map((upload) => ({
          submissionId: submission.id,
          athleteId: userId,
          fileName: upload.fileName,
          fileUrl: upload.fileUrl,
          mimeType: upload.mimeType,
          sizeBytes: upload.sizeBytes,
          kind: upload.kind,
          status: "uploaded"
          }))
        });
      }

      const refreshedSubmission = await prisma.assignmentSubmission.findUnique({
        where: {
          id: submission.id
        },
        include: {
          linkedActivities: true,
          uploads: true
        }
      });

      const hasLinkedActivities = Boolean(refreshedSubmission?.linkedActivities.length);
      const hasUploads = Boolean(refreshedSubmission?.uploads.length);
      const hasNotes = Boolean((refreshedSubmission?.notes ?? "").trim());
      const nextStatus: AssignmentStatus =
        hasLinkedActivities || hasUploads || hasNotes
          ? "submitted"
          : "assigned";

      await prisma.assignmentSubmission.update({
        where: {
          id: submission.id
        },
        data: {
          status: nextStatus,
          submittedAt: nextStatus === "submitted" ? new Date() : null
        }
      });

      await this.invalidateClubUsers(assignment.clubId, ["assignments", "dashboard", "team"]);

      const refreshedAssignments = await prisma.coachAssignment.findMany({
        where: { id: assignmentId },
        include: {
          submissions: {
            where: { athleteId: userId },
            include: {
              linkedActivities: {
                include: {
                  activity: true
                },
                orderBy: {
                  createdAt: "desc"
                }
              },
              excludedActivities: {
                select: {
                  activityId: true
                }
              },
              uploads: {
                orderBy: { uploadedAt: "desc" }
              }
          }
        }
      }
    });

      return this.toAssignmentDomain(userId, refreshedAssignments[0]);
  }

  async listSocialPostsForUser(userId: string): Promise<SocialPost[]> {
    const clubIds = await this.getClubIdsForUser(userId);

    const posts = await prisma.socialPost.findMany({
      where: {
        OR: [
          { visibility: "public" },
          clubIds.length > 0 ? { clubId: { in: clubIds } } : { authorId: userId }
        ]
      },
      include: {
        author: {
          select: {
            displayName: true
          }
        },
        club: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 20
    });

    return posts.map(mapSocialPost);
  }

  async createSocialPost(userId: string, input: SocialPostInput): Promise<SocialPost> {
    if (input.clubId) {
      await this.assertClubMembership(userId, input.clubId);
    }

    const post = await prisma.socialPost.create({
      data: {
        authorId: userId,
        clubId: input.clubId,
        content: input.content,
        highlightedResult: input.highlightedResult,
        tags: input.tags ?? [],
        visibility: input.visibility
      },
      include: {
        author: {
          select: {
            displayName: true
          }
        },
        club: {
          select: {
            name: true
          }
        }
      }
    });

    return mapSocialPost(post);
  }

  async deleteSocialPost(userId: string, postId: string): Promise<void> {
    const post = await prisma.socialPost.findUnique({
      where: { id: postId },
      select: {
        id: true,
        authorId: true
      }
    });

    if (!post) {
      throw new Error("Social post not found.");
    }

    if (post.authorId !== userId) {
      throw new Error("You can only remove your own posts.");
    }

    await prisma.socialPost.delete({
      where: { id: postId }
    });
  }

  async listRecruitingPrograms(userId: string, query: RecruitingProgramsListQuery = {}): Promise<RecruitingProgram[]> {
    const currentUserIsVerifiedCoach = Boolean(
      await prisma.coachVerification.findFirst({
        where: {
          userId,
          status: "verified"
        },
        select: {
          id: true
        }
      })
    );
    const normalizedSearch = query.search?.trim();
    const where: Prisma.CollegeProgramWhereInput = {
      ...(query.level ? { level: query.level } : {}),
      ...(query.savedOnly ? { bookmarks: { some: { userId } } } : {}),
      ...(normalizedSearch
        ? {
            OR: [
              { schoolName: { contains: normalizedSearch, mode: "insensitive" } },
              { city: { contains: normalizedSearch, mode: "insensitive" } },
              { state: { contains: normalizedSearch, mode: "insensitive" } },
              { conference: { contains: normalizedSearch, mode: "insensitive" } },
              { crossCountryFocus: { contains: normalizedSearch, mode: "insensitive" } },
              { cultureNote: { contains: normalizedSearch, mode: "insensitive" } },
              { sourceOrganization: { contains: normalizedSearch, mode: "insensitive" } },
              { searchDocument: { contains: normalizedSearch, mode: "insensitive" } }
            ]
          }
        : {})
    };

    const programs = await prisma.collegeProgram.findMany({
      where,
      include: {
        club: {
          select: {
            id: true,
            name: true
          }
        },
        standards: {
          orderBy: [{ eventName: "asc" }, { category: "asc" }]
        },
        bookmarks: {
          where: { userId },
          select: { id: true }
        },
        sourceCoach: {
          select: {
            displayName: true
          }
        },
        members: {
          include: {
            claimedBy: {
              select: {
                displayName: true
              }
            },
            marks: {
              orderBy: [{ eventName: "asc" }]
            }
          },
          orderBy: [{ isCurrentMember: "desc" }, { displayName: "asc" }]
        },
        reviews: {
          include: {
            author: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: [{ createdAt: "desc" }]
        }
      },
      orderBy: [{ level: "asc" }, { division: "asc" }, { schoolName: "asc" }]
    });

    const visiblePrograms = programs
      .filter((program) => program.catalogSource !== "seed_catalog")
      .reduce<typeof programs>((selectedPrograms, program) => {
        const displayKey = getRecruitingProgramDisplayKey(program);
        const existingIndex = selectedPrograms.findIndex(
          (candidate) => getRecruitingProgramDisplayKey(candidate) === displayKey
        );

        if (existingIndex === -1) {
          selectedPrograms.push(program);
          return selectedPrograms;
        }

        const existingProgram = selectedPrograms[existingIndex];
        if (scoreRecruitingProgramCandidate(program) > scoreRecruitingProgramCandidate(existingProgram)) {
          selectedPrograms[existingIndex] = program;
        }

        return selectedPrograms;
      }, []);

    const mappedPrograms = visiblePrograms.map((program) =>
      mapRecruitingProgram(program, userId, { currentUserIsVerifiedCoach })
    );
    const filteredPrograms =
      query.source
        ? mappedPrograms.filter((program) => program.compareMetrics.dataStatus === query.source)
        : mappedPrograms;
    const sortMode = query.sort ?? "recommended";
    const sortedPrograms =
      sortMode === "alphabetical"
        ? [...filteredPrograms].sort((left, right) => left.schoolName.localeCompare(right.schoolName))
        : [...filteredPrograms].sort((left, right) => {
            const leftScore =
              Math.round(left.compareMetrics.completenessScore / 8) +
              (left.isBookmarked ? 12 : 0) +
              (left.compareMetrics.dataStatus === "verified_program"
                ? 8
                : left.compareMetrics.dataStatus === "official_results"
                  ? 5
                  : left.compareMetrics.dataStatus === "identity_enriched"
                    ? 2
                    : 0) +
              left.compareMetrics.verifiedReviewCount * 3 +
              left.compareMetrics.reviewCount +
              Math.min(left.compareMetrics.currentMemberCount, 8) +
              (left.compareMetrics.entryBandStatus === "verified"
                ? 4
                : left.compareMetrics.entryBandStatus === "estimated"
                  ? 2
                  : 0) +
              (left.compareMetrics.contactLevel === "coach_and_admissions"
                ? 4
                : left.compareMetrics.contactLevel === "coach_only" || left.compareMetrics.contactLevel === "admissions_only"
                  ? 2
                  : left.compareMetrics.contactLevel === "website_only"
                    ? 1
                    : 0);
            const rightScore =
              Math.round(right.compareMetrics.completenessScore / 8) +
              (right.isBookmarked ? 12 : 0) +
              (right.compareMetrics.dataStatus === "verified_program"
                ? 8
                : right.compareMetrics.dataStatus === "official_results"
                  ? 5
                  : right.compareMetrics.dataStatus === "identity_enriched"
                    ? 2
                    : 0) +
              right.compareMetrics.verifiedReviewCount * 3 +
              right.compareMetrics.reviewCount +
              Math.min(right.compareMetrics.currentMemberCount, 8) +
              (right.compareMetrics.entryBandStatus === "verified"
                ? 4
                : right.compareMetrics.entryBandStatus === "estimated"
                  ? 2
                  : 0) +
              (right.compareMetrics.contactLevel === "coach_and_admissions"
                ? 4
                : right.compareMetrics.contactLevel === "coach_only" || right.compareMetrics.contactLevel === "admissions_only"
                  ? 2
                  : right.compareMetrics.contactLevel === "website_only"
                    ? 1
                    : 0);

            if (rightScore !== leftScore) {
              return rightScore - leftScore;
            }

            return left.schoolName.localeCompare(right.schoolName);
          });

    return sortedPrograms.slice(0, query.limit ?? 60);
  }

  async toggleRecruitingBookmark(userId: string, programId: string): Promise<{ bookmarked: boolean }> {
    const existingBookmark = await prisma.recruitingBookmark.findUnique({
      where: {
        userId_programId: {
          userId,
          programId
        }
      }
    });

    if (existingBookmark) {
      await prisma.recruitingBookmark.delete({
        where: {
          userId_programId: {
            userId,
            programId
          }
        }
      });

      return {
        bookmarked: false
      };
    }

    await prisma.recruitingBookmark.create({
      data: {
        userId,
        programId
      }
    });

    return {
      bookmarked: true
    };
  }

  async getCoachVerification(userId: string): Promise<CoachVerification | undefined> {
    const verification = await prisma.coachVerification.findUnique({
      where: { userId }
    });

    return mapCoachVerification(verification);
  }

  async requestCoachVerification(userId: string, input: CoachVerificationRequestInput): Promise<CoachVerification> {
    const existingVerification = await prisma.coachVerification.findUnique({
      where: { userId }
    });

    if (existingVerification?.status === "verified") {
      throw new Error("Verified coach profiles must be updated through support review.");
    }

    const verification = await prisma.coachVerification.upsert({
      where: { userId },
      update: {
        organizationName: input.organizationName,
        level: input.level,
        title: input.title,
        status: "pending",
        verifiedAt: null,
        notes: input.notes
      },
      create: {
        userId,
        organizationName: input.organizationName,
        level: input.level,
        title: input.title,
        status: "pending",
        notes: input.notes
      }
    });

    const pendingReview = await this.getPendingCoachVerificationByUserId(userId);
    if (pendingReview) {
      this.realtimeService.upsertPendingCoachVerification(pendingReview);
    }
    this.realtimeService.invalidateUsers([userId], ["profile"]);

    return mapCoachVerification(verification)!;
  }

  async listPendingCoachVerifications(): Promise<PendingCoachVerificationReview[]> {
    const verifications = await prisma.coachVerification.findMany({
      where: { status: "pending" },
      include: {
        user: {
          select: {
            displayName: true,
            email: true
          }
        }
      },
      orderBy: [{ updatedAt: "desc" }]
    });

    return verifications.map(mapPendingCoachVerificationReview);
  }

  async reviewCoachVerification(
    userId: string,
    input: { status: "verified" | "rejected"; notes?: string }
  ): Promise<CoachVerification> {
    const verification = await prisma.coachVerification.update({
      where: { userId },
      data: {
        status: input.status,
        notes: input.notes,
        verifiedAt: input.status === "verified" ? new Date() : null
      }
    });

    await this.notificationService.sendPushToUsers([userId], {
      title: "Coach verification updated",
      body:
        input.status === "verified"
          ? "Your coach account is now verified."
          : "Your coach verification request was reviewed.",
      data: {
        tab: "profile"
      }
    });

    this.realtimeService.invalidateUsers([userId], ["profile", "recruiting"]);
    this.realtimeService.removePendingCoachVerification(userId);

    return mapCoachVerification(verification)!;
  }

  async createRecruitingProgram(userId: string, input: RecruitingProgramInput): Promise<RecruitingProgram> {
    const verification = await this.assertVerifiedCoach(userId);

    if (verification.level !== input.level) {
      throw new Error("Verified coaches can only publish programs for their approved level.");
    }

    if (input.level === "pro" && input.division !== "pro") {
      throw new Error("Professional programs must use the pro division.");
    }

    if (input.level === "college" && input.division === "pro") {
      throw new Error("College programs must use a college division.");
    }

    const canonicalKey = buildProgramCanonicalKey({
      schoolName: input.schoolName,
      level: input.level,
      division: input.division,
      state: input.state
    });
    const searchDocument = buildProgramSearchDocument({
      schoolName: input.schoolName,
      city: input.city,
      state: input.state,
      conference: input.conference,
      crossCountryFocus: input.crossCountryFocus,
      cultureNote: input.cultureNote,
      coachContactName: input.coachContactName,
      sourceOrganization: verification.organizationName,
      standards: input.standards
    });

    const existingProgram = await prisma.collegeProgram.findUnique({
      where: { canonicalKey },
      select: { id: true, sourceCoachId: true, clubId: true }
    });

    if (existingProgram?.sourceCoachId && existingProgram.sourceCoachId !== userId) {
      throw new Error("A verified coach already manages this program.");
    }

    const program = await prisma.collegeProgram.upsert({
      where: existingProgram ? { id: existingProgram.id } : { canonicalKey },
      update: {
        schoolName: input.schoolName,
        level: input.level,
        division: input.division,
        city: input.city,
        state: input.state,
        conference: input.conference,
        website: input.website,
        coachContactName: input.coachContactName,
        coachContactEmail: input.coachContactEmail,
        admissionsContactEmail: input.admissionsContactEmail,
        admissionsContactUrl: input.admissionsContactUrl,
        crossCountryFocus: input.crossCountryFocus,
        cultureNote: input.cultureNote,
        rosterSize: input.rosterSize,
        verificationStatus: "verified",
        sourceCoachId: userId,
        sourceOrganization: verification.organizationName,
        catalogSource: "coach_verified",
        canonicalKey,
        searchDocument,
        lastImportedAt: new Date(),
        standards: {
          deleteMany: {},
          create: input.standards.map((standard) => ({
            eventName: standard.eventName,
            mark: standard.mark,
            category: standard.category
          }))
        }
      },
      create: {
        schoolName: input.schoolName,
        level: input.level,
        division: input.division,
        city: input.city,
        state: input.state,
        conference: input.conference,
        website: input.website,
        coachContactName: input.coachContactName,
        coachContactEmail: input.coachContactEmail,
        admissionsContactEmail: input.admissionsContactEmail,
        admissionsContactUrl: input.admissionsContactUrl,
        crossCountryFocus: input.crossCountryFocus,
        cultureNote: input.cultureNote,
        rosterSize: input.rosterSize,
        verificationStatus: "verified",
        sourceCoachId: userId,
        sourceOrganization: verification.organizationName,
        catalogSource: "coach_verified",
        canonicalKey,
        searchDocument,
        lastImportedAt: new Date(),
        standards: {
          create: input.standards.map((standard) => ({
            eventName: standard.eventName,
            mark: standard.mark,
            category: standard.category
          }))
        }
      },
      include: {
        club: {
          select: {
            id: true,
            name: true
          }
        },
        standards: {
          orderBy: [{ eventName: "asc" }, { category: "asc" }]
        },
        bookmarks: {
          select: { id: true }
        },
        sourceCoach: {
          select: {
            displayName: true
          }
        },
        members: {
          include: {
            claimedBy: {
              select: {
                displayName: true
              }
            },
            marks: {
              orderBy: [{ eventName: "asc" }]
            }
          },
          orderBy: [{ isCurrentMember: "desc" }, { displayName: "asc" }]
        },
        reviews: {
          include: {
            author: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: [{ createdAt: "desc" }]
        }
      }
    });

    await this.ensureProgramClubForCoach({
      programId: program.id,
      existingClubId: existingProgram?.clubId ?? null,
      coachUserId: userId,
      schoolName: input.schoolName,
      city: input.city,
      crossCountryFocus: input.crossCountryFocus,
      cultureNote: input.cultureNote
    });

    const syncedProgram = await this.getRecruitingProgramWithRelations(program.id, userId);
    if (!syncedProgram) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(syncedProgram, userId, { currentUserIsVerifiedCoach: true });
  }

  async updateRecruitingProgram(userId: string, programId: string, input: RecruitingProgramInput): Promise<RecruitingProgram> {
    await this.assertVerifiedCoach(userId);
    const existingProgram = await prisma.collegeProgram.findUnique({
      where: { id: programId },
      select: {
        id: true,
        sourceCoachId: true,
        level: true,
        clubId: true
      }
    });

    if (!existingProgram) {
      throw new Error("Program not found.");
    }

    if (existingProgram.sourceCoachId !== userId) {
      throw new Error("Only the verified coach who manages this program can update it.");
    }

    if (existingProgram.level !== input.level) {
      throw new Error("Programs cannot change between college and pro after creation.");
    }

    const canonicalKey = buildProgramCanonicalKey({
      schoolName: input.schoolName,
      level: input.level,
      division: input.division,
      state: input.state
    });
    const searchDocument = buildProgramSearchDocument({
      schoolName: input.schoolName,
      city: input.city,
      state: input.state,
      conference: input.conference,
      crossCountryFocus: input.crossCountryFocus,
      cultureNote: input.cultureNote,
      coachContactName: input.coachContactName,
      sourceOrganization: input.schoolName,
      standards: input.standards
    });

    const program = await prisma.collegeProgram.update({
      where: { id: programId },
      data: {
        schoolName: input.schoolName,
        division: input.division,
        city: input.city,
        state: input.state,
        conference: input.conference,
        website: input.website,
        coachContactName: input.coachContactName,
        coachContactEmail: input.coachContactEmail,
        admissionsContactEmail: input.admissionsContactEmail,
        admissionsContactUrl: input.admissionsContactUrl,
        crossCountryFocus: input.crossCountryFocus,
        cultureNote: input.cultureNote,
        rosterSize: input.rosterSize,
        canonicalKey,
        searchDocument,
        catalogSource: "coach_verified",
        lastImportedAt: new Date(),
        standards: {
          deleteMany: {},
          create: input.standards.map((standard) => ({
            eventName: standard.eventName,
            mark: standard.mark,
            category: standard.category
          }))
        }
      },
      include: {
        club: {
          select: {
            id: true,
            name: true
          }
        },
        standards: {
          orderBy: [{ eventName: "asc" }, { category: "asc" }]
        },
        bookmarks: {
          where: { userId },
          select: { id: true }
        },
        sourceCoach: {
          select: {
            displayName: true
          }
        },
        members: {
          include: {
            claimedBy: {
              select: {
                displayName: true
              }
            },
            marks: {
              orderBy: [{ eventName: "asc" }]
            }
          },
          orderBy: [{ isCurrentMember: "desc" }, { displayName: "asc" }]
        },
        reviews: {
          include: {
            author: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: [{ createdAt: "desc" }]
        }
      }
    });

    await this.ensureProgramClubForCoach({
      programId: program.id,
      existingClubId: existingProgram.clubId ?? null,
      coachUserId: userId,
      schoolName: input.schoolName,
      city: input.city,
      crossCountryFocus: input.crossCountryFocus,
      cultureNote: input.cultureNote
    });

    const syncedProgram = await this.getRecruitingProgramWithRelations(program.id, userId);
    if (!syncedProgram) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(syncedProgram, userId, { currentUserIsVerifiedCoach: true });
  }

  async claimRecruitingProgram(userId: string, programId: string): Promise<RecruitingProgram> {
    const verification = await this.assertVerifiedCoach(userId);

    const existingProgram = await prisma.collegeProgram.findUnique({
      where: { id: programId },
      select: {
        id: true,
        level: true,
        schoolName: true,
        city: true,
        crossCountryFocus: true,
        cultureNote: true,
        sourceCoachId: true,
        clubId: true
      }
    });

    if (!existingProgram) {
      throw new Error("Program not found.");
    }

    if (existingProgram.level !== verification.level) {
      throw new Error("Verified coaches can only manage programs for their approved level.");
    }

    if (existingProgram.sourceCoachId && existingProgram.sourceCoachId !== userId) {
      throw new Error("A verified coach already manages this program.");
    }

    await prisma.collegeProgram.update({
      where: { id: programId },
      data: {
        sourceCoachId: userId,
        sourceOrganization: verification.organizationName,
        verificationStatus: "verified",
        catalogSource: "coach_verified",
        lastImportedAt: new Date()
      }
    });

    await this.ensureProgramClubForCoach({
      programId,
      existingClubId: existingProgram.clubId ?? null,
      coachUserId: userId,
      schoolName: existingProgram.schoolName,
      city: existingProgram.city,
      crossCountryFocus: existingProgram.crossCountryFocus,
      cultureNote: existingProgram.cultureNote
    });

    const program = await this.getRecruitingProgramWithRelations(programId, userId);
    if (!program) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(program, userId, { currentUserIsVerifiedCoach: true });
  }

  async createProgramReview(
    userId: string,
    programId: string,
    input: RecruitingProgramReviewInput
  ): Promise<RecruitingProgram> {
    if (input.rating < 1 || input.rating > 5) {
      throw new Error("Ratings must be between 1 and 5.");
    }

    await prisma.programReview.upsert({
      where: {
        programId_authorUserId: {
          programId,
          authorUserId: userId
        }
      },
      update: {
        rating: input.rating,
        body: input.body,
        anonymous: input.anonymous ?? false
      },
      create: {
        programId,
        authorUserId: userId,
        rating: input.rating,
        body: input.body,
        anonymous: input.anonymous ?? false
      }
    });

    const program = await this.getRecruitingProgramWithRelations(programId, userId);
    if (!program) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(program, userId);
  }

  async claimProgramMemberProfile(userId: string, memberProfileId: string): Promise<RecruitingProgram> {
    const memberProfile = await prisma.programMemberProfile.findUnique({
      where: { id: memberProfileId },
      select: {
        id: true,
        programId: true,
        claimedByUserId: true,
        eventFocus: true,
        isCurrentMember: true,
        program: {
          select: {
            clubId: true,
            sourceCoachId: true,
            schoolName: true,
            city: true,
            crossCountryFocus: true,
            cultureNote: true
          }
        }
      }
    });

    if (!memberProfile) {
      throw new Error("Program member profile not found.");
    }

    if (memberProfile.claimedByUserId && memberProfile.claimedByUserId !== userId) {
      throw new Error("This roster profile has already been claimed.");
    }

    await prisma.programMemberProfile.update({
      where: { id: memberProfileId },
      data: {
        claimedByUserId: userId
      }
    });

    let linkedClubId = memberProfile.program.clubId;

    if (memberProfile.isCurrentMember && !linkedClubId && memberProfile.program.sourceCoachId) {
      linkedClubId = await this.ensureProgramClubForCoach({
        programId: memberProfile.programId,
        existingClubId: null,
        coachUserId: memberProfile.program.sourceCoachId,
        schoolName: memberProfile.program.schoolName,
        city: memberProfile.program.city,
        crossCountryFocus: memberProfile.program.crossCountryFocus,
        cultureNote: memberProfile.program.cultureNote
      });
    }

    if (memberProfile.isCurrentMember && linkedClubId) {
      await this.ensureClaimedProgramMemberClubMembership({
        userId,
        clubId: linkedClubId,
        eventFocus: memberProfile.eventFocus
      });
    }

    const program = await this.getRecruitingProgramWithRelations(memberProfile.programId, userId);
    if (!program) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(program, userId);
  }

  async updateProgramMemberProfile(
    userId: string,
    memberProfileId: string,
    input: ProgramMemberProfileInput
  ): Promise<RecruitingProgram> {
    const memberProfile = await prisma.programMemberProfile.findUnique({
      where: { id: memberProfileId },
      select: {
        id: true,
        programId: true,
        claimedByUserId: true
      }
    });

    if (!memberProfile) {
      throw new Error("Program member profile not found.");
    }

    if (memberProfile.claimedByUserId !== userId) {
      throw new Error("Only the athlete who claimed this profile can edit personal details.");
    }

    await prisma.programMemberProfile.update({
      where: { id: memberProfileId },
      data: {
        favoriteMovie: input.favoriteMovie,
        favoriteAthlete: input.favoriteAthlete,
        personalNote: input.personalNote
      }
    });

    const program = await this.getRecruitingProgramWithRelations(memberProfile.programId, userId);
    if (!program) {
      throw new Error("Program not found.");
    }

    return mapRecruitingProgram(program, userId);
  }

  async listPendingPersonalBestReviews(userId: string): Promise<PendingPersonalBestReview[]> {
    await this.assertVerifiedCoach(userId);

    const pendingReviews = await prisma.personalBest.findMany({
      where: {
        status: "pending",
        athlete: {
          clubMemberships: {
            some: {
              club: {
                ownerId: userId
              }
            }
          }
        }
      },
      include: {
        athlete: {
          select: {
            id: true,
            displayName: true
          }
        }
      },
      orderBy: [{ updatedAt: "desc" }, { eventName: "asc" }]
    });

    return pendingReviews.map(mapPendingPersonalBestReview);
  }

  async listPersonalBestsForUser(userId: string): Promise<VerifiedPersonalBest[]> {
    const personalBests = await prisma.personalBest.findMany({
      where: { userId },
      include: {
        verifiedBy: {
          select: {
            displayName: true
          }
        }
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }, { eventName: "asc" }]
    });

    return personalBests.map(mapPersonalBest);
  }

  async createPersonalBest(userId: string, input: PersonalBestInput): Promise<VerifiedPersonalBest> {
    const personalBest = await prisma.personalBest.create({
      data: {
        userId,
        eventName: input.eventName,
        mark: input.mark,
        season: input.season,
        sourceNote: input.sourceNote,
        status: "pending"
      },
      include: {
        verifiedBy: {
          select: {
            displayName: true
          }
        }
      }
    });

    this.realtimeService.invalidateUsers([userId], ["profile"]);

    return mapPersonalBest(personalBest);
  }

  async verifyPersonalBest(
    actorUserId: string,
    personalBestId: string,
    input: PersonalBestVerificationInput
  ): Promise<VerifiedPersonalBest> {
    const verification = await prisma.coachVerification.findUnique({
      where: { userId: actorUserId }
    });

    if (!verification || verification.status !== "verified") {
      throw new Error("Only verified coaches can verify personal bests.");
    }

    const personalBest = await prisma.personalBest.update({
      where: { id: personalBestId },
      data: {
        status: input.status,
        verifiedById: actorUserId,
        sourceNote: input.sourceNote
      },
      include: {
        verifiedBy: {
          select: {
            displayName: true
          }
        }
      }
    });

    await this.notificationService.sendPushToUsers([personalBest.userId], {
      title: "Personal best review",
      body: `${personalBest.eventName} was marked ${input.status}.`,
      data: {
        tab: "profile"
      }
    });

    this.realtimeService.invalidateUsers([personalBest.userId], ["profile", "dashboard"]);

    return mapPersonalBest(personalBest);
  }

  async listChatConversations(userId: string): Promise<ChatConversationSummary[]> {
    const conversations = await prisma.chatConversation.findMany({
      where: {
        participants: {
          some: { userId }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                shareOnlineStatus: true
              }
            }
          }
        },
        messages: {
          include: {
            sender: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 1
        }
      },
      orderBy: {
        updatedAt: "desc"
      }
    });

    const unreadCounts = await Promise.all(
      conversations.map(async (conversation) => {
        const activeParticipant = conversation.participants.find((participant) => participant.user.id === userId);
        const unreadCount = activeParticipant
          ? await prisma.chatMessage.count({
              where: {
                conversationId: conversation.id,
                senderId: {
                  not: userId
                },
                createdAt: {
                  gt: activeParticipant.lastReadAt
                }
              }
            })
          : 0;

        return {
          ...conversation,
          unreadCount
        };
      })
    );

    return unreadCounts.map((conversation) =>
      mapChatConversation(conversation, {
        isUserOnline: (participantUserId) => this.realtimeService.isUserOnline(participantUserId)
      })
    );
  }

  async createChatConversation(
    userId: string,
    input: CreateChatConversationInput
  ): Promise<ChatConversationSummary> {
    if (input.clubId) {
      await this.assertClubMembership(userId, input.clubId);
    }

    const participantUserIds = [...new Set(input.participantUserIds.filter((participantId) => participantId !== userId))];

    if (!participantUserIds.length) {
      throw new Error("Choose at least one additional participant.");
    }

    const participants = await prisma.user.findMany({
      where: {
        id: {
          in: participantUserIds
        }
      },
      include: {
        coachVerification: {
          select: {
            status: true
          }
        },
        nilPartnerVerification: {
          select: {
            status: true
          }
        }
      }
    });

    if (participants.length !== participantUserIds.length) {
      throw new Error("One or more selected participants could not be found.");
    }

    const resolvedTitle =
      input.title?.trim() ||
      participants
        .map((participant) => participant.displayName)
        .slice(0, 3)
        .join(", ");

    const creatorVerification = await prisma.coachVerification.findUnique({
      where: { userId }
    });
    const creatorNilVerification = await prisma.nilPartnerVerification.findUnique({
      where: { userId }
    });

    const creatorRole =
      creatorVerification?.status === "verified"
        ? "coach"
        : creatorNilVerification?.status === "verified"
          ? "partner"
        : input.type === "recruiting"
          ? "athlete"
          : "athlete";

    const conversation = await prisma.chatConversation.create({
      data: {
        title: resolvedTitle,
        type: input.type,
        clubId: input.clubId,
        createdById: userId,
        participants: {
          create: [
            {
              userId,
              role: creatorRole as "coach" | "athlete" | "recruit" | "partner"
            },
            ...participants.map((participant) => ({
              userId: participant.id,
              role:
                input.type === "recruiting"
                  ? "recruit"
                  : participant.coachVerification?.status === "verified"
                    ? "coach"
                    : participant.nilPartnerVerification?.status === "verified"
                      ? "partner"
                    : "athlete" as "coach" | "athlete" | "recruit" | "partner"
            }))
          ]
        }
      }
    });

    const createdConversation = await prisma.chatConversation.findUniqueOrThrow({
      where: { id: conversation.id },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                shareOnlineStatus: true
              }
            }
          }
        },
        messages: {
          include: {
            sender: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 1
        }
      }
    });

    const summary = mapChatConversation({
      ...createdConversation,
      unreadCount: 0
    }, {
      isUserOnline: (participantUserId) => this.realtimeService.isUserOnline(participantUserId)
    });

    await this.pushConversationSummaries(
      conversation.id,
      createdConversation.participants.map((participant) => participant.user.id)
    );

    return summary;
  }

  async getOrCreateNilApplicationConversation(
    userId: string,
    applicationId: string
  ): Promise<ChatConversationSummary> {
    const application = await prisma.brandDealApplication.findUnique({
      where: { id: applicationId },
      include: {
        user: {
          select: {
            id: true,
            displayName: true
          }
        },
        opportunity: {
          select: {
            brandName: true,
            campaignTitle: true,
            createdById: true,
            createdBy: {
              select: {
                id: true,
                displayName: true
              }
            }
          }
        },
        conversation: {
          include: {
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    displayName: true,
                    shareOnlineStatus: true
                  }
                }
              }
            },
            messages: {
              include: {
                sender: {
                  select: {
                    displayName: true
                  }
                }
              },
              orderBy: {
                createdAt: "desc"
              },
              take: 1
            }
          }
        }
      }
    });

    if (!application) {
      throw new Error("Application not found.");
    }

    const organizerUserId = application.opportunity.createdById;
    const applicantUserId = application.user.id;

    if (userId !== applicantUserId && userId !== organizerUserId) {
      throw new Error("Only the applicant or verified organizer can open this NIL conversation.");
    }

    if (application.conversation) {
      return this.getChatConversationSummaryForUser(userId, application.conversation.id);
    }

    if (!organizerUserId || !application.opportunity.createdBy) {
      throw new Error("This NIL opportunity does not have an assigned organizer account.");
    }

    const conversation = await prisma.chatConversation.create({
      data: {
        title: `NIL Application: ${application.opportunity.brandName} + ${application.user.displayName}`,
        type: "recruiting",
        nilApplicationId: application.id,
        createdById: userId,
        participants: {
          create: [
            {
              userId: applicantUserId,
              role: "athlete"
            },
            {
              userId: organizerUserId,
              role: "partner"
            }
          ]
        },
        messages: {
          create: {
            senderId: userId,
            body: `Application chat opened for ${application.opportunity.campaignTitle}.`
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                shareOnlineStatus: true
              }
            }
          }
        },
        messages: {
          include: {
            sender: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 1
        }
      }
    });

    await this.notificationService.sendPushToUsers(
      [applicantUserId, organizerUserId].filter((participantId) => participantId !== userId),
      {
        title: "NIL application chat opened",
        body: `${application.opportunity.campaignTitle} now has a dedicated message thread.`,
        data: {
          tab: "chat",
          conversationId: conversation.id
        }
      }
    );

    await this.pushConversationSummaries(conversation.id, [applicantUserId, organizerUserId]);

    return mapChatConversation({
      ...conversation,
      unreadCount: 0
    }, {
      isUserOnline: (participantUserId) => this.realtimeService.isUserOnline(participantUserId)
    });
  }

  async listChatMessages(userId: string, conversationId: string): Promise<ChatMessage[]> {
    await this.assertConversationParticipant(userId, conversationId);

    const messages = await prisma.chatMessage.findMany({
      where: { conversationId },
      include: {
        attachments: {
          orderBy: {
            uploadedAt: "asc"
          }
        },
        sender: {
          select: {
            displayName: true
          }
        }
      },
      orderBy: {
        createdAt: "asc"
      }
    });

    await prisma.chatParticipant.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      },
      data: {
        lastReadAt: new Date()
      }
    });

    await this.pushConversationSummaries(conversationId);

    return Promise.all(messages.map((message) => this.toChatMessageDomain(message)));
  }

  async markChatConversationRead(userId: string, conversationId: string): Promise<void> {
    await this.assertConversationParticipant(userId, conversationId);

    await prisma.chatParticipant.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      },
      data: {
        lastReadAt: new Date()
      }
    });

    await this.pushConversationSummaries(conversationId);
  }

  async sendChatMessage(userId: string, conversationId: string, input: ChatMessageInput): Promise<ChatMessage> {
    await this.assertConversationParticipant(userId, conversationId);
    const trimmedBody = input.body?.trim();

    if (!trimmedBody && !input.attachments?.length) {
      throw new Error("Message must include text or at least one attachment.");
    }

    const message = await prisma.$transaction(async (tx) => {
      const createdMessage = await tx.chatMessage.create({
        data: {
          conversationId,
          senderId: userId,
          body: trimmedBody || "Sent an attachment"
        }
      });

      if (input.attachments?.length) {
        const validatedAttachments = await Promise.all(
          input.attachments.map(async (attachment) => {
            if (attachment.storageBucket && attachment.storageObjectPath) {
              return {
                fileName: attachment.fileName,
                fileUrl: await this.storageService.validatePreparedChatUploadReference(userId, conversationId, {
                  storageBucket: attachment.storageBucket,
                  storageObjectPath: attachment.storageObjectPath,
                  kind: attachment.kind,
                  mimeType: attachment.mimeType,
                  sizeBytes: attachment.sizeBytes
                }),
                mimeType: attachment.mimeType,
                sizeBytes: attachment.sizeBytes,
                kind: attachment.kind
              };
            }

            if (attachment.fileUrl) {
              return {
                fileName: attachment.fileName,
                fileUrl: attachment.fileUrl,
                mimeType: attachment.mimeType,
                sizeBytes: attachment.sizeBytes,
                kind: attachment.kind
              };
            }

            throw new Error("Each chat attachment must include a verified storage reference.");
          })
        );

        await tx.chatMessageAttachment.createMany({
          data: validatedAttachments.map((attachment) => ({
            messageId: createdMessage.id,
            uploaderId: userId,
            fileName: attachment.fileName,
            fileUrl: attachment.fileUrl,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
            kind: attachment.kind
          }))
        });
      }

      await tx.chatConversation.update({
        where: { id: conversationId },
        data: {
          updatedAt: new Date()
        }
      });

      await tx.chatParticipant.update({
        where: {
          conversationId_userId: {
            conversationId,
            userId
          }
        },
        data: {
          lastReadAt: new Date()
        }
      });

      return tx.chatMessage.findUniqueOrThrow({
        where: {
          id: createdMessage.id
        },
        include: {
          attachments: {
            orderBy: {
              uploadedAt: "asc"
            }
          },
          sender: {
            select: {
              displayName: true
            }
          }
        }
      });
    });

    const recipientIds = await prisma.chatParticipant.findMany({
      where: {
        conversationId,
        userId: {
          not: userId
        }
      },
      select: {
        userId: true
      }
    });

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
      select: {
        title: true
      }
    });

    await this.notificationService.sendPushToUsers(
      recipientIds.map((recipient) => recipient.userId),
      {
        title: conversation?.title ?? "New message",
        body: `${message.sender.displayName}: ${message.body}`,
        data: {
          tab: "chat",
          conversationId
        }
      }
    );

    await this.pushConversationSummaries(conversationId, [userId, ...recipientIds.map((recipient) => recipient.userId)]);

    return this.toChatMessageDomain(message);
  }

  private async getRecruitingProgramWithRelations(programId: string, userId: string) {
    return prisma.collegeProgram.findUnique({
      where: { id: programId },
      include: {
        club: {
          select: {
            id: true,
            name: true
          }
        },
        standards: {
          orderBy: [{ eventName: "asc" }, { category: "asc" }]
        },
        bookmarks: {
          where: { userId },
          select: { id: true }
        },
        sourceCoach: {
          select: {
            displayName: true
          }
        },
        members: {
          include: {
            claimedBy: {
              select: {
                displayName: true
              }
            },
            marks: {
              orderBy: [{ eventName: "asc" }]
            }
          },
          orderBy: [{ isCurrentMember: "desc" }, { displayName: "asc" }]
        },
        reviews: {
          include: {
            author: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: [{ createdAt: "desc" }]
        }
      }
    });
  }

  private async ensureProgramClubForCoach(input: {
    programId: string;
    existingClubId?: string | null;
    coachUserId: string;
    schoolName: string;
    city: string;
    crossCountryFocus: string;
    cultureNote: string;
  }): Promise<string> {
    const clubDescription = this.buildProgramClubDescription(input.schoolName, input.crossCountryFocus, input.cultureNote);

    return prisma.$transaction(async (tx) => {
      let clubId = input.existingClubId ?? null;
      let priorOwnerId: string | null = null;

      if (clubId) {
        const existingClub = await tx.club.findUnique({
          where: { id: clubId },
          select: {
            id: true,
            ownerId: true
          }
        });

        if (existingClub) {
          priorOwnerId = existingClub.ownerId;
          await tx.club.update({
            where: { id: clubId },
            data: {
              ownerId: input.coachUserId,
              name: input.schoolName,
              description: clubDescription,
              city: input.city,
              skillBand: "advanced",
              paceMin: 5.25,
              paceMax: 9.5,
              weeklyMileageMin: 20,
              weeklyMileageMax: 90,
              visibility: "private"
            }
          });
        } else {
          clubId = null;
        }
      }

      if (!clubId) {
        const club = await tx.club.create({
          data: {
            id: `club_${crypto.randomUUID()}`,
            ownerId: input.coachUserId,
            name: input.schoolName,
            description: clubDescription,
            city: input.city,
            latitude: 0,
            longitude: 0,
            skillBand: "advanced",
            paceMin: 5.25,
            paceMax: 9.5,
            weeklyMileageMin: 20,
            weeklyMileageMax: 90,
            visibility: "private",
            memberships: {
              create: {
                userId: input.coachUserId,
                role: "owner"
              }
            }
          },
          select: {
            id: true
          }
        });

        clubId = club.id;
      }

      if (priorOwnerId && priorOwnerId !== input.coachUserId) {
        await tx.clubMembership.updateMany({
          where: {
            clubId,
            userId: priorOwnerId
          },
          data: {
            role: "member"
          }
        });
      }

      await tx.clubMembership.upsert({
        where: {
          clubId_userId: {
            clubId,
            userId: input.coachUserId
          }
        },
        update: {
          role: "owner"
        },
        create: {
          clubId,
          userId: input.coachUserId,
          role: "owner"
        }
      });

      await tx.collegeProgram.update({
        where: { id: input.programId },
        data: {
          clubId
        }
      });

      await this.syncClaimedProgramMembersToClubTx(tx, input.programId, clubId);

      return clubId;
    });
  }

  private async syncClaimedProgramMembersToClubTx(
    tx: Prisma.TransactionClient,
    programId: string,
    clubId: string
  ): Promise<void> {
    const claimedMembers = await tx.programMemberProfile.findMany({
      where: {
        programId,
        isCurrentMember: true,
        claimedByUserId: {
          not: null
        }
      },
      select: {
        claimedByUserId: true,
        eventFocus: true
      }
    });

    for (const member of claimedMembers) {
      if (!member.claimedByUserId) {
        continue;
      }

      const disciplineRole = this.deriveCoachDisciplineRole(member.eventFocus);
      await tx.clubMembership.upsert({
        where: {
          clubId_userId: {
            clubId,
            userId: member.claimedByUserId
          }
        },
        update: {
          disciplineRole
        },
        create: {
          clubId,
          userId: member.claimedByUserId,
          role: "member",
          disciplineRole
        }
      });
    }
  }

  private async ensureClaimedProgramMemberClubMembership(input: {
    userId: string;
    clubId: string;
    eventFocus: string;
  }): Promise<void> {
    const disciplineRole = this.deriveCoachDisciplineRole(input.eventFocus);

    await prisma.clubMembership.upsert({
      where: {
        clubId_userId: {
          clubId: input.clubId,
          userId: input.userId
        }
      },
      update: {
        disciplineRole
      },
      create: {
        clubId: input.clubId,
        userId: input.userId,
        role: "member",
        disciplineRole
      }
    });
  }

  private deriveCoachDisciplineRole(eventFocus: string): "mid_distance" | "long_distance" | "cross_country" | "sprinter" {
    const normalized = eventFocus.trim().toLowerCase();

    if (
      normalized.includes("sprint") ||
      normalized.includes("hurdle") ||
      normalized.includes("jump") ||
      normalized.includes("throw")
    ) {
      return "sprinter";
    }

    if (normalized.includes("cross") || normalized.includes("xc")) {
      return "cross_country";
    }

    if (
      normalized.includes("middle") ||
      normalized.includes("mid") ||
      normalized.includes("800") ||
      normalized.includes("1500") ||
      normalized.includes("1600")
    ) {
      return "mid_distance";
    }

    if (
      normalized.includes("distance") ||
      normalized.includes("3000") ||
      normalized.includes("3200") ||
      normalized.includes("5000") ||
      normalized.includes("5k") ||
      normalized.includes("10k") ||
      normalized.includes("steeple")
    ) {
      return "long_distance";
    }

    return "mid_distance";
  }

  private buildProgramClubDescription(schoolName: string, crossCountryFocus: string, cultureNote: string): string {
    const focus = crossCountryFocus.trim();
    const culture = cultureNote.trim();

    if (focus && culture) {
      return `${schoolName} team workspace. ${focus} ${culture}`.trim();
    }

    if (focus) {
      return `${schoolName} team workspace. ${focus}`.trim();
    }

    if (culture) {
      return `${schoolName} team workspace. ${culture}`.trim();
    }

    return `${schoolName} team workspace.`;
  }

  async broadcastUserConversationPresence(userId: string): Promise<void> {
    const conversations = await prisma.chatParticipant.findMany({
      where: {
        userId
      },
      select: {
        conversationId: true
      }
    });

    for (const conversation of conversations) {
      await this.pushConversationSummaries(conversation.conversationId);
    }
  }

  private async toAssignmentDomain(userId: string, assignment: {
      id: string;
      clubId: string;
      title: string;
      description: string;
      dueAt: Date;
      type: CoachAssignment["type"];
      kind: AssignmentKind;
      externalUrl: string | null;
      coachName: string;
      submissions: Array<{
        id: string;
        athleteId: string;
        notes: string | null;
        coachReviewNote: string | null;
        status: AssignmentStatus;
        reviewedAt: Date | null;
        linkedActivities: Array<{
          activity: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            provider: NormalizedActivity["provider"];
            providerActivityId: string;
            title: string;
            startedAt: Date;
            distanceMeters: number;
            movingTimeSeconds: number;
            elapsedTimeSeconds: number;
            elevationGainMeters: number;
            averageHeartRate: number | null;
            averagePaceSecondsPerKm: number;
            sportType: NormalizedActivity["sportType"];
            visibility: NormalizedActivity["visibility"];
            sourcePayloadJson: unknown;
          };
        }>;
        excludedActivities: Array<{
          activityId: string;
        }>;
        uploads: Array<{
          id: string;
          submissionId: string;
        athleteId: string;
        fileName: string;
        fileUrl: string;
        mimeType: string | null;
        sizeBytes: number | null;
        kind: UploadKind;
        status: "uploaded" | "processing" | "reviewed";
        uploadedAt: Date;
      }>;
      }>;
    }): Promise<CoachAssignment> {
      const submission = assignment.submissions[0];
      const linkedActivities =
        submission?.linkedActivities.map((linkedActivity) =>
          toDomainActivity(linkedActivity.activity as Parameters<typeof toDomainActivity>[0])
        ) ?? [];
      const excludedActivityIds =
        submission?.excludedActivities.map((excludedActivity) => excludedActivity.activityId) ?? [];
      const availableActivities =
        assignment.kind === "training"
          ? await this.getAssignableActivitiesForAssignment(
              userId,
              assignment.dueAt,
              [...linkedActivities.map((activity) => activity.id), ...excludedActivityIds]
            )
          : [];
      const uploads = submission?.uploads
        ? await Promise.all(submission.uploads.map((upload) => this.toUploadDomain(upload)))
        : [];

    return {
      id: assignment.id,
      clubId: assignment.clubId,
        title: assignment.title,
        description: assignment.description,
        dueAt: assignment.dueAt.toISOString(),
        type: assignment.type,
        kind: assignment.kind,
        externalUrl: assignment.externalUrl ?? undefined,
        coachName: assignment.coachName,
        status: submission?.status ?? "assigned",
        notes: submission?.notes ?? undefined,
        reviewedAt: submission?.reviewedAt?.toISOString() ?? undefined,
        coachReviewNote: submission?.coachReviewNote ?? undefined,
        linkedActivities,
        availableActivities,
        uploads
      };
    }

  private async toUploadDomain(upload: {
    id: string;
    submissionId: string;
    athleteId: string;
    fileName: string;
    fileUrl: string;
    mimeType: string | null;
    sizeBytes: number | null;
    kind: UploadKind;
    status: "uploaded" | "processing" | "reviewed";
    uploadedAt: Date;
  }): Promise<AssignmentUpload> {
    return mapUpload({
      ...upload,
      fileUrl: await this.storageService.createSignedDownloadUrl(upload.fileUrl, upload.fileName)
    });
  }

  private async toChatAttachmentDomain(attachment: {
    id: string;
    messageId: string;
    uploaderId: string;
    fileName: string;
    fileUrl: string;
    mimeType: string | null;
    sizeBytes: number | null;
    kind: UploadKind;
    uploadedAt: Date;
  }): Promise<ChatMessageAttachment> {
    return {
      id: attachment.id,
      messageId: attachment.messageId,
      uploaderId: attachment.uploaderId,
      fileName: attachment.fileName,
      fileUrl: await this.storageService.createSignedDownloadUrl(attachment.fileUrl, attachment.fileName),
      mimeType: attachment.mimeType ?? undefined,
      sizeBytes: attachment.sizeBytes ?? undefined,
      kind: attachment.kind,
      uploadedAt: attachment.uploadedAt.toISOString()
    };
  }

  private async toChatMessageDomain(message: {
    id: string;
    conversationId: string;
    senderId: string;
    body: string;
    createdAt: Date;
    sender: {
      displayName: string;
    };
    attachments: Array<{
      id: string;
      messageId: string;
      uploaderId: string;
      fileName: string;
      fileUrl: string;
      mimeType: string | null;
      sizeBytes: number | null;
      kind: UploadKind;
      uploadedAt: Date;
    }>;
  }): Promise<ChatMessage> {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      senderName: message.sender.displayName,
      body: message.body,
      attachments: await Promise.all(
        message.attachments.map((attachment) => this.toChatAttachmentDomain(attachment))
      ),
      createdAt: message.createdAt.toISOString()
    };
  }

  private async syncTrainingAssignmentsForUser(userId: string, clubIds: string[]): Promise<void> {
    if (!clubIds.length) {
      return;
    }

    const trainingAssignments = await prisma.coachAssignment.findMany({
      where: {
        clubId: {
          in: clubIds
        },
        kind: "training"
      },
      select: {
        id: true,
        dueAt: true
      }
    });

    await Promise.all(
      trainingAssignments.map(async (assignment) => {
        const submission = await prisma.assignmentSubmission.upsert({
          where: {
            assignmentId_athleteId: {
              assignmentId: assignment.id,
              athleteId: userId
            }
          },
          update: {},
          create: {
            assignmentId: assignment.id,
            athleteId: userId,
            status: "assigned"
          }
        });

        const existingLinks = await prisma.assignmentSubmissionActivity.count({
          where: {
            submissionId: submission.id
          }
        });
        const excludedActivities = await prisma.assignmentSubmissionActivityExclusion.findMany({
          where: {
            submissionId: submission.id
          },
          select: {
            activityId: true
          }
        });
        const excludedActivityIds = new Set(excludedActivities.map((activity) => activity.activityId));

        const { start, end } = this.getAssignmentActivityWindow(assignment.dueAt);
        const activities = await prisma.activity.findMany({
          where: {
            userId,
            sportType: {
              in: ["run", "trail_run"]
            },
            startedAt: {
              gte: start,
              lt: end
            }
          },
          select: {
            id: true
          }
        });

        const newActivities = activities.filter((activity) => !excludedActivityIds.has(activity.id));

        if (!newActivities.length) {
          return;
        }

        await prisma.assignmentSubmissionActivity.createMany({
          data: newActivities.map((activity) => ({
            submissionId: submission.id,
            activityId: activity.id
          })),
          skipDuplicates: true
        });

        await prisma.assignmentSubmission.update({
          where: {
            id: submission.id
          },
          data: {
            status: existingLinks > 0 || newActivities.length || Boolean(submission.notes?.trim()) ? "submitted" : submission.status,
            submittedAt: submission.submittedAt ?? new Date()
          }
        });
      })
    );
  }

  private async getAssignableActivitiesForAssignment(
    userId: string,
    dueAt: Date,
    excludedActivityIds: string[]
  ): Promise<NormalizedActivity[]> {
    const { start, end } = this.getAssignmentActivityWindow(dueAt);
    const activities = await prisma.activity.findMany({
      where: {
        userId,
        sportType: {
          in: ["run", "trail_run"]
        },
        startedAt: {
          gte: start,
          lt: end
        },
        id: excludedActivityIds.length
          ? {
              notIn: excludedActivityIds
            }
          : undefined
      },
      orderBy: {
        startedAt: "desc"
      }
    });

    return activities.map(toDomainActivity);
  }

  private getAssignmentActivityWindow(dueAt: Date): { start: Date; end: Date } {
    const start = new Date(dueAt);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }

  private async findNextEvent(clubIds: string[]): Promise<MeetEvent | undefined> {
    if (!clubIds.length) {
      return undefined;
    }

    const nextEvent = await prisma.event.findFirst({
      where: {
        clubId: {
          in: clubIds
        },
        scheduledAt: {
          gte: new Date()
        }
      },
      orderBy: {
        scheduledAt: "asc"
      }
    });

    return nextEvent ? toDomainEvent(nextEvent) : undefined;
  }

  private async getClubIdsForUser(userId: string): Promise<string[]> {
    const memberships = await prisma.clubMembership.findMany({
      where: { userId },
      select: { clubId: true }
    });

    return memberships.map((membership) => membership.clubId);
  }

  private async invalidateClubUsers(
    clubId: string,
    scopes: Array<"dashboard" | "assignments" | "team">
  ): Promise<void> {
    const memberships = await prisma.clubMembership.findMany({
      where: { clubId },
      select: { userId: true }
    });

    this.realtimeService.invalidateUsers(
      memberships.map((membership) => membership.userId),
      scopes
    );
  }

  private async assertClubMembership(userId: string, clubId: string): Promise<void> {
    const membership = await prisma.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId
        }
      }
    });

    if (!membership) {
      throw new Error("Athlete is not a member of that team.");
    }
  }

  private async assertConversationParticipant(userId: string, conversationId: string): Promise<void> {
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!participant) {
      throw new Error("User is not a participant in that conversation.");
    }
  }

  private async getUnreadChatCount(userId: string): Promise<number> {
    const participants = await prisma.chatParticipant.findMany({
      where: { userId },
      select: {
        conversationId: true,
        lastReadAt: true
      }
    });

    const unreadCounts = await Promise.all(
      participants.map((participant) =>
        prisma.chatMessage.count({
          where: {
            conversationId: participant.conversationId,
            senderId: {
              not: userId
            },
            createdAt: {
              gt: participant.lastReadAt
            }
          }
        })
      )
    );

    return unreadCounts.reduce((total, count) => total + count, 0);
  }

  private async getChatConversationSummaryForUser(
    userId: string,
    conversationId: string
  ): Promise<ChatConversationSummary> {
    const conversation = await prisma.chatConversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                shareOnlineStatus: true
              }
            }
          }
        },
        messages: {
          include: {
            sender: {
              select: {
                displayName: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 1
        }
      }
    });

    if (!conversation) {
      throw new Error("Conversation not found.");
    }

    const activeParticipant = conversation.participants.find((participant) => participant.user.id === userId);
    const unreadCount = activeParticipant
      ? await prisma.chatMessage.count({
          where: {
            conversationId,
            senderId: {
              not: userId
            },
            createdAt: {
              gt: activeParticipant.lastReadAt
            }
          }
        })
      : 0;

    return mapChatConversation({
      ...conversation,
      unreadCount
    }, {
      isUserOnline: (participantUserId) => this.realtimeService.isUserOnline(participantUserId)
    });
  }

  private async pushConversationSummaries(conversationId: string, participantIds?: string[]): Promise<void> {
    const resolvedParticipantIds = participantIds ?? (
      await prisma.chatParticipant.findMany({
        where: {
          conversationId
        },
        select: {
          userId: true
        }
      })
    ).map((participant) => participant.userId);

    const participantSummaries = await Promise.all(
      [...new Set(resolvedParticipantIds)].map(async (participantId) => ({
        userId: participantId,
        conversation: await this.getChatConversationSummaryForUser(participantId, conversationId)
      }))
    );

    for (const participantSummary of participantSummaries) {
      this.realtimeService.sendConversationToUser(participantSummary.userId, participantSummary.conversation);
    }
  }

  private async getPendingTeamReviewCount(userId: string): Promise<number> {
    const verification = await prisma.coachVerification.findUnique({
      where: { userId },
      select: {
        status: true
      }
    });

    if (verification?.status !== "verified") {
      return 0;
    }

    return prisma.personalBest.count({
      where: {
        status: "pending",
        athlete: {
          clubMemberships: {
            some: {
              club: {
                ownerId: userId
              }
            }
          }
        }
      }
    });
  }

  private async getPendingCoachVerificationByUserId(
    userId: string
  ): Promise<PendingCoachVerificationReview | null> {
    const verification = await prisma.coachVerification.findFirst({
      where: {
        userId,
        status: "pending"
      },
      include: {
        user: {
          select: {
            displayName: true,
            email: true
          }
        }
      }
    });

    return verification ? mapPendingCoachVerificationReview(verification) : null;
  }

  private async assertVerifiedCoach(userId: string): Promise<{
    organizationName: string;
    level: "college" | "pro";
  }> {
    const verification = await prisma.coachVerification.findUnique({
      where: { userId }
    });

    if (!verification || verification.status !== "verified") {
      throw new Error("This action requires a verified coach account.");
    }

    return {
      organizationName: verification.organizationName,
      level: verification.level
    };
  }
}
