import type { Club, Event, UserProfile } from "@victorylap/domain";

type SeedVitals = {
  userId: string;
  restingHeartRate?: number;
  maxHeartRate?: number;
  sleepHours?: number;
  hydrationLiters?: number;
  sorenessLevel: number;
  stressLevel: "low" | "moderate" | "high";
  injuryStatus: "healthy" | "monitoring" | "rehab";
};

type SeedMembership = {
  clubId: string;
  userId: string;
  role: "owner" | "member";
};

type SeedAssignment = {
  id: string;
  clubId: string;
  title: string;
  description: string;
  dueAt: string;
  type: "easy_run" | "tempo" | "track_session" | "long_run" | "strength" | "race_prep" | "recovery";
  kind: "training" | "upload";
  externalUrl?: string;
  coachName: string;
};

type SeedAssignmentSubmission = {
  id: string;
  assignmentId: string;
  athleteId: string;
  notes?: string;
  status: "assigned" | "in_progress" | "submitted" | "reviewed";
  submittedAt?: string;
};

type SeedUpload = {
  id: string;
  submissionId: string;
  athleteId: string;
  fileName: string;
  fileUrl: string;
  kind: "video" | "image" | "document" | "gps" | "spreadsheet";
  status: "uploaded" | "processing" | "reviewed";
  uploadedAt: string;
};

type SeedSocialPost = {
  id: string;
  authorId: string;
  clubId?: string;
  content: string;
  highlightedResult?: string;
  tags: string[];
  visibility: "team" | "public" | "coaches";
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

type SeedCollegeProgram = {
  id: string;
  schoolName: string;
  level: "college" | "pro";
  division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  city: string;
  state: string;
  conference: string;
  website?: string;
  coachContactName?: string;
  coachContactEmail?: string;
  coachStaff?: Array<{
    name: string;
    title?: string;
    email?: string;
    phone?: string;
  }>;
  admissionsContactEmail?: string;
  crossCountryFocus: string;
  cultureNote: string;
  rosterSize: number;
  verificationStatus: "pending" | "verified" | "rejected";
  sourceCoachId?: string;
  sourceOrganization?: string;
  catalogSource?: string;
  catalogSourceId?: string;
  lastSourceUpdatedAt?: string;
};

type SeedProgramReview = {
  id: string;
  programId: string;
  authorUserId: string;
  rating: number;
  body: string;
  anonymous?: boolean;
};

type SeedProgramMemberProfile = {
  id: string;
  programId: string;
  displayName: string;
  classYear?: string;
  hometown?: string;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember?: boolean;
  claimedByUserId?: string;
  favoriteMovie?: string;
  favoriteAthlete?: string;
  personalNote?: string;
};

type SeedProgramMemberMark = {
  id: string;
  memberProfileId: string;
  eventName: string;
  mark: string;
};

type SeedRecruitingStandard = {
  id: string;
  programId: string;
  eventName: string;
  mark: string;
  category: "target" | "development" | "walk_on";
};

type SeedBookmark = {
  userId: string;
  programId: string;
};

type SeedActivity = {
  id: string;
  userId: string;
  provider: "strava" | "garmin" | "coros";
  providerActivityId: string;
  title: string;
  startedAt: string;
  distanceMeters: number;
  movingTimeSeconds: number;
  elapsedTimeSeconds: number;
  elevationGainMeters: number;
  averageHeartRate?: number;
  averagePaceSecondsPerKm: number;
  sportType: "run" | "trail_run" | "walk";
  visibility: "private" | "followers" | "public";
  sourcePayloadJson: Record<string, unknown>;
};

type SeedCoachVerification = {
  id: string;
  userId: string;
  organizationName: string;
  level: "college" | "pro";
  title: string;
  status: "pending" | "verified" | "rejected";
  verifiedAt?: string;
  notes?: string;
};

type SeedNilPartnerVerification = {
  id: string;
  userId: string;
  organizationName: string;
  title: string;
  website?: string;
  status: "pending" | "verified" | "rejected";
  verifiedAt?: string;
  notes?: string;
};

type SeedPersonalBest = {
  id: string;
  userId: string;
  eventName: string;
  mark: string;
  season?: string;
  status: "pending" | "verified" | "rejected";
  verifiedById?: string;
  sourceNote?: string;
};

type SeedChatConversation = {
  id: string;
  title: string;
  type: "team" | "recruiting";
  clubId?: string;
  createdById: string;
};

type SeedChatParticipant = {
  conversationId: string;
  userId: string;
  role: "coach" | "athlete" | "recruit";
  lastReadAt?: string;
};

type SeedChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type SeedBrandDealOpportunity = {
  id: string;
  createdById?: string;
  brandName: string;
  campaignTitle: string;
  summary: string;
  compensation: string;
  deliverables: string;
  locationType: string;
  sportFocus: string;
  acceptedRoles: string[];
  applicationDeadline: string;
  status: "open" | "paused" | "closed";
  complianceStatus: "pending" | "missing_disclosure" | "flagged" | "approved";
  complianceNotes?: string;
  disclosureRequired: boolean;
  termsVersion?: string;
  flagged?: boolean;
  flagReason?: string;
  verifiedOrganization?: string;
};

type SeedBrandDealApplication = {
  id: string;
  opportunityId: string;
  userId: string;
  pitch: string;
  status:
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
  complianceStatus: "pending" | "missing_disclosure" | "flagged" | "approved";
  paymentStatus: "not_applicable" | "pending" | "scheduled" | "paid" | "disputed";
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
};

type SeedContentReport = {
  id: string;
  reporterUserId: string;
  targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review";
  targetId: string;
  reason: string;
  details?: string;
  status: "open" | "reviewed" | "dismissed" | "actioned";
};

export const seedUsers: UserProfile[] = [
  {
    id: "user_1",
    email: "user_1@example.com",
    displayName: "Casey Nguyen",
    homeCity: "Los Angeles",
    isAdmin: false,
    shareOnlineStatus: true,
    weeklyMileageTarget: 32,
    preferredPaceMinPerMile: [8, 10],
    experienceLevel: "intermediate",
    preferredDistancesKm: [5, 10, 21.1]
  },
  {
    id: "user_2",
    email: "user_2@example.com",
    displayName: "Jordan Ellis",
    homeCity: "Irvine",
    isAdmin: false,
    shareOnlineStatus: false,
    weeklyMileageTarget: 44,
    preferredPaceMinPerMile: [6.2, 7.4],
    experienceLevel: "advanced",
    preferredDistancesKm: [1.6, 3.2, 5, 8]
  },
  {
    id: "user_3",
    email: "coach_ramirez@example.com",
    displayName: "Coach Elena Ramirez",
    homeCity: "Newport Beach",
    isAdmin: false,
    shareOnlineStatus: true,
    weeklyMileageTarget: 0,
    preferredPaceMinPerMile: [0, 0],
    experienceLevel: "advanced",
    preferredDistancesKm: [1.6, 3.2, 5]
  },
  {
    id: "user_4",
    email: "coach_hale@example.com",
    displayName: "Coach Marcus Hale",
    homeCity: "Portland",
    isAdmin: false,
    shareOnlineStatus: true,
    weeklyMileageTarget: 0,
    preferredPaceMinPerMile: [0, 0],
    experienceLevel: "advanced",
    preferredDistancesKm: [1.6, 5, 10]
  }
];

export const seedClubs: Club[] = [
  {
    id: "club_1",
    ownerId: "user_1",
    name: "Westside Tempo Club",
    description: "Structured tempo sessions and long runs for intermediate runners.",
    city: "Santa Monica",
    latitude: 34.0195,
    longitude: -118.4912,
    skillBand: "intermediate",
    typicalPaceMinPerMile: [7.5, 9.5],
    weeklyMileageBand: [20, 50],
    visibility: "public",
    memberCount: 1
  },
  {
    id: "club_2",
    ownerId: "user_3",
    name: "Harbor XC Collective",
    description: "Coach-led cross country squad built around progression, recruiting prep, and race travel.",
    city: "Newport Beach",
    latitude: 33.6189,
    longitude: -117.9298,
    skillBand: "advanced",
    typicalPaceMinPerMile: [5.6, 7.1],
    weeklyMileageBand: [35, 70],
    visibility: "public",
    memberCount: 3
  }
];

export const seedEvents: Event[] = [
  {
    id: "event_1",
    clubId: "club_1",
    title: "Thursday Tempo",
    scheduledAt: "2026-04-09T18:00:00.000Z",
    distanceKm: 10,
    surface: "road",
    capacity: 40
  },
  {
    id: "event_2",
    clubId: "club_2",
    title: "Invitational Preview Session",
    scheduledAt: "2026-04-11T15:30:00.000Z",
    distanceKm: 6,
    surface: "track",
    capacity: 24
  }
];

export const seedMemberships: SeedMembership[] = [
  { clubId: "club_1", userId: "user_1", role: "owner" },
  { clubId: "club_2", userId: "user_3", role: "owner" },
  { clubId: "club_2", userId: "user_2", role: "member" },
  { clubId: "club_2", userId: "user_1", role: "member" }
];

export const seedVitals: SeedVitals[] = [
  {
    userId: "user_1",
    restingHeartRate: 48,
    maxHeartRate: 191,
    sleepHours: 8.1,
    hydrationLiters: 2.7,
    sorenessLevel: 4,
    stressLevel: "moderate",
    injuryStatus: "healthy"
  }
];

export const seedAssignments: SeedAssignment[] = [
  {
    id: "assignment_1",
    clubId: "club_2",
    title: "Tuesday Track Splits",
    description: "Upload your 6x800 splits, post-workout notes, and a quick form video from rep 4.",
    dueAt: "2026-04-08T05:00:00.000Z",
    type: "track_session",
    kind: "training",
    coachName: "Coach Ramirez"
  },
  {
    id: "assignment_2",
    clubId: "club_2",
    title: "Recruiting Packet Refresh",
    description: "Share your latest PR sheet and unofficial transcript before the weekend call block.",
    dueAt: "2026-04-12T17:00:00.000Z",
    type: "race_prep",
    kind: "upload",
    externalUrl: "https://example.com/recruiting-packet-guide",
    coachName: "Coach Ramirez"
  }
];

export const seedAssignmentSubmissions: SeedAssignmentSubmission[] = [
  {
    id: "submission_1",
    assignmentId: "assignment_1",
    athleteId: "user_1",
    notes: "Hit 2:39 average with even pacing. Last rep closed hard.",
    status: "submitted",
    submittedAt: "2026-04-05T13:00:00.000Z"
  },
  {
    id: "submission_2",
    assignmentId: "assignment_2",
    athleteId: "user_1",
    status: "in_progress"
  }
];

export const seedUploads: SeedUpload[] = [
  {
    id: "upload_1",
    submissionId: "submission_1",
    athleteId: "user_1",
    fileName: "800m-rep4-form.mp4",
    fileUrl: "https://example.com/uploads/800m-rep4-form.mp4",
    kind: "video",
    status: "reviewed",
    uploadedAt: "2026-04-05T13:05:00.000Z"
  },
  {
    id: "upload_2",
    submissionId: "submission_1",
    athleteId: "user_1",
    fileName: "track-splits.csv",
    fileUrl: "https://example.com/uploads/track-splits.csv",
    kind: "spreadsheet",
    status: "uploaded",
    uploadedAt: "2026-04-05T13:06:00.000Z"
  }
];

export const seedSocialPosts: SeedSocialPost[] = [
  {
    id: "post_1",
    authorId: "user_2",
    clubId: "club_2",
    content: "Saturday workout locked. Bring flats, warm gear, and your race notebook.",
    highlightedResult: "Meet preview posted",
    tags: ["meetweek", "track"],
    visibility: "team",
    likeCount: 14,
    commentCount: 5,
    createdAt: "2026-04-05T09:30:00.000Z"
  },
  {
    id: "post_2",
    authorId: "user_1",
    clubId: "club_2",
    content: "New 1600m PR in the final rep set. Legs felt smooth after Monday reset.",
    highlightedResult: "4:58 1600m workout split",
    tags: ["pr", "1600m", "xcbuild"],
    visibility: "public",
    likeCount: 27,
    commentCount: 8,
    createdAt: "2026-04-05T07:15:00.000Z"
  }
];

export const seedCollegePrograms: SeedCollegeProgram[] = [
  {
    id: "program_4",
    schoolName: "Pepperdine University",
    level: "college",
    division: "ncaa_d1",
    city: "Malibu",
    state: "CA",
    conference: "WCC",
    website: "https://pepperdinewaves.com/sports/cross-country/roster",
    coachContactName: "Lauren Floris",
    coachContactEmail: "XCTrack@Pepperdine.edu",
    coachStaff: [
      { name: "Lauren Floris", title: "Head Coach", email: "XCTrack@Pepperdine.edu", phone: "(310) 506-4165" },
      { name: "Victor Pataky", title: "Assistant Coach", email: "XCTrack@Pepperdine.edu", phone: "(310) 506-4165" },
      { name: "Rayshawn Johnson", title: "Assistant Coach (Sprints/Hurdles)", email: "XCTrack@Pepperdine.edu" }
    ],
    admissionsContactEmail: "admission@pepperdine.edu",
    crossCountryFocus: "Division I cross country and distance-track program competing in the WCC and MPSF with public roster and result data available through Pepperdine Waves Athletics.",
      cultureNote: "Public profile generated from official Pepperdine roster, coaching staff, and 2025 result pages. Current athletes can claim their profile to add personal details, but objective roster and mark data stay read-only.",
      rosterSize: 27,
      verificationStatus: "pending",
      sourceOrganization: "Pepperdine Waves Athletics (public data)",
      catalogSource: "public_roster",
      catalogSourceId: "pepperdine-waves-track-xc-2025",
      lastSourceUpdatedAt: "2026-04-09T00:00:00.000Z"
    }
  ];

export const seedRecruitingStandards: SeedRecruitingStandard[] = [
  { id: "standard_9", programId: "program_4", eventName: "1500m", mark: "4:32.68", category: "target" },
  { id: "standard_10", programId: "program_4", eventName: "5000m", mark: "16:38.36", category: "target" },
  { id: "standard_11", programId: "program_4", eventName: "1500m (Men)", mark: "3:54.60", category: "development" },
  { id: "standard_12", programId: "program_4", eventName: "3000m Steeple", mark: "9:13.16", category: "development" }
];

export const seedBookmarks: SeedBookmark[] = [];

export const seedProgramMemberProfiles: SeedProgramMemberProfile[] = [
  {
    id: "program_member_6",
    programId: "program_4",
    displayName: "Micah Brighton",
    classYear: "Freshman",
    hometown: "Maui, Hawaii",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_7",
    programId: "program_4",
    displayName: "Parker Buchheit",
    classYear: "Graduate",
    hometown: "Powder Springs, GA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_8",
    programId: "program_4",
    displayName: "Ryan Fabian",
    classYear: "Senior",
    hometown: "Oxnard, CA",
    eventFocus: "Mid-distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_9",
    programId: "program_4",
    displayName: "Elijah Gentry",
    classYear: "Sophomore",
    hometown: "New York, NY",
    eventFocus: "Distance / Steeple",
    objectiveSummary: "1500m 3:54.60 | 3000mSC 9:13.16"
  },
  {
    id: "program_member_10",
    programId: "program_4",
    displayName: "Henry Hicks",
    classYear: "Junior",
    hometown: "Atlanta, GA",
    eventFocus: "Mid-distance / Distance",
    objectiveSummary: "1000m 2:34.40 school record"
  },
  {
    id: "program_member_11",
    programId: "program_4",
    displayName: "Colin Knowles",
    classYear: "Sophomore",
    hometown: "Batavia, IL",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_12",
    programId: "program_4",
    displayName: "Kaleb McElfish",
    classYear: "Junior",
    hometown: "Rancho Santa Margarita, CA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_13",
    programId: "program_4",
    displayName: "Alex Nield",
    classYear: "Sophomore",
    hometown: "Austin, TX",
    eventFocus: "Mid-distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_14",
    programId: "program_4",
    displayName: "Gordy Nilsen",
    classYear: "Junior",
    hometown: "Boulder, CO",
    eventFocus: "Distance",
    objectiveSummary: "1500m 3:55.40 | 3000m 8:20.53 school record"
  },
  {
    id: "program_member_15",
    programId: "program_4",
    displayName: "Rowan Nilsen",
    classYear: "Junior",
    hometown: "Boulder, CO",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_16",
    programId: "program_4",
    displayName: "Dominic Silhol",
    classYear: "Junior",
    hometown: "Mequon, WI",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_17",
    programId: "program_4",
    displayName: "Beckett Sullivan",
    classYear: "Freshman",
    hometown: "Riverside, CA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_18",
    programId: "program_4",
    displayName: "Patrick Thomas",
    classYear: "Senior",
    hometown: "Paso Robles, CA",
    eventFocus: "Distance / Steeple",
    objectiveSummary: "3000mSC 9:44.13"
  },
  {
    id: "program_member_19",
    programId: "program_4",
    displayName: "Daniel Whitaker",
    classYear: "Senior",
    hometown: "Lexington, KY",
    eventFocus: "Mid-distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_20",
    programId: "program_4",
    displayName: "Riley Burgess",
    classYear: "Sophomore",
    hometown: "Clovis, CA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_21",
    programId: "program_4",
    displayName: "Lizzy Crawford",
    classYear: "Junior",
    hometown: "Thornton, CO",
    eventFocus: "Distance",
    objectiveSummary: "1500m 4:32.68 | 5000m 16:38.36 | 6K 21:04.5"
  },
  {
    id: "program_member_22",
    programId: "program_4",
    displayName: "Kennedy Duralde",
    classYear: "Sophomore",
    hometown: "Chino Hills, CA",
    eventFocus: "Distance",
    objectiveSummary: "5K XC 19:57.3 | 6K 23:59.4"
  },
  {
    id: "program_member_23",
    programId: "program_4",
    displayName: "Ashley Eagan",
    classYear: "Senior",
    hometown: "St. Petersburg, FL",
    eventFocus: "Mid-distance",
    objectiveSummary: "Indoor mile 5:16.74"
  },
  {
    id: "program_member_24",
    programId: "program_4",
    displayName: "Jessica Guardino",
    classYear: "Junior",
    hometown: "Monte Sereno, CA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_25",
    programId: "program_4",
    displayName: "Emma Martinez",
    classYear: "Junior",
    hometown: "Palmerton, PA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_26",
    programId: "program_4",
    displayName: "Hannah Miller",
    classYear: "Junior",
    hometown: "Temecula, CA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_27",
    programId: "program_4",
    displayName: "Lacey Reedy",
    classYear: "Junior",
    hometown: "Saint Simons Island, GA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_28",
    programId: "program_4",
    displayName: "Hannah Renager",
    classYear: "Senior",
    hometown: "Clifton, VA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_29",
    programId: "program_4",
    displayName: "Kayla Renner",
    classYear: "Junior",
    hometown: "Centennial, CO",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_30",
    programId: "program_4",
    displayName: "Grace Simpson",
    classYear: "Sophomore",
    hometown: "Pinehurst, NC",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_31",
    programId: "program_4",
    displayName: "Renee Skiera",
    classYear: "Junior",
    hometown: "Arlington Heights, IL",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  },
  {
    id: "program_member_32",
    programId: "program_4",
    displayName: "Avery Smith",
    classYear: "Junior",
    hometown: "Bellingham, WA",
    eventFocus: "Distance",
    objectiveSummary: "Official 2025 Pepperdine XC roster listing"
  }
];

export const seedProgramMemberMarks: SeedProgramMemberMark[] = [
  { id: "member_mark_12", memberProfileId: "program_member_9", eventName: "1500m", mark: "3:54.60" },
  { id: "member_mark_13", memberProfileId: "program_member_9", eventName: "3000m Steeple", mark: "9:13.16" },
  { id: "member_mark_14", memberProfileId: "program_member_10", eventName: "1000m", mark: "2:34.40" },
  { id: "member_mark_15", memberProfileId: "program_member_14", eventName: "1500m", mark: "3:55.40" },
  { id: "member_mark_16", memberProfileId: "program_member_14", eventName: "3000m", mark: "8:20.53" },
  { id: "member_mark_17", memberProfileId: "program_member_18", eventName: "3000m Steeple", mark: "9:44.13" },
  { id: "member_mark_18", memberProfileId: "program_member_21", eventName: "1500m", mark: "4:32.68" },
  { id: "member_mark_19", memberProfileId: "program_member_21", eventName: "5000m", mark: "16:38.36" },
  { id: "member_mark_20", memberProfileId: "program_member_21", eventName: "6K XC", mark: "21:04.5" },
  { id: "member_mark_21", memberProfileId: "program_member_22", eventName: "5K XC", mark: "19:57.3" },
  { id: "member_mark_22", memberProfileId: "program_member_22", eventName: "6K XC", mark: "23:59.4" },
  { id: "member_mark_23", memberProfileId: "program_member_23", eventName: "Indoor Mile", mark: "5:16.74" }
];

export const seedProgramReviews: SeedProgramReview[] = [];

export const seedActivities: SeedActivity[] = [
  {
    id: "activity_1",
    userId: "user_1",
    provider: "strava",
    providerActivityId: "strava_1001",
    title: "Threshold Progression",
    startedAt: "2026-04-05T06:20:00.000Z",
    distanceMeters: 11200,
    movingTimeSeconds: 2890,
    elapsedTimeSeconds: 3040,
    elevationGainMeters: 72,
    averageHeartRate: 165,
    averagePaceSecondsPerKm: 258,
    sportType: "run",
    visibility: "followers",
    sourcePayloadJson: {
      source: "seed"
    }
  },
  {
    id: "activity_2",
    userId: "user_1",
    provider: "strava",
    providerActivityId: "strava_1002",
    title: "Easy Shakeout",
    startedAt: "2026-04-04T23:10:00.000Z",
    distanceMeters: 5200,
    movingTimeSeconds: 1570,
    elapsedTimeSeconds: 1650,
    elevationGainMeters: 26,
    averageHeartRate: 142,
    averagePaceSecondsPerKm: 302,
    sportType: "run",
    visibility: "followers",
    sourcePayloadJson: {
      source: "seed"
    }
  }
];

export const seedCoachVerifications: SeedCoachVerification[] = [];

export const seedNilPartnerVerifications: SeedNilPartnerVerification[] = [
  {
    id: "nil_verification_1",
    userId: "user_4",
    organizationName: "PaceLab Performance",
    title: "Partnership Director",
    website: "https://pacelab.example.com",
    status: "verified",
    verifiedAt: "2026-04-03T17:00:00.000Z",
    notes: "Verified against public partnerships page."
  },
  {
    id: "nil_verification_2",
    userId: "user_2",
    organizationName: "Harbor Collective",
    title: "Athlete Partnerships Lead",
    website: "https://harborcollective.example.com",
    status: "pending",
    notes: "Submitted with campaign references and public contact page."
  }
];

export const seedPersonalBests: SeedPersonalBest[] = [
  {
    id: "pb_1",
    userId: "user_1",
    eventName: "1600m",
    mark: "4:58.32",
    season: "2026 Track",
    status: "verified",
    verifiedById: "user_3",
    sourceNote: "Meet file uploaded and manually confirmed."
  },
  {
    id: "pb_2",
    userId: "user_1",
    eventName: "5K XC",
    mark: "16:21",
    season: "2025 XC",
    status: "verified",
    verifiedById: "user_3",
    sourceNote: "Chip timing link attached."
  },
  {
    id: "pb_3",
    userId: "user_2",
    eventName: "3200m",
    mark: "9:36.44",
    season: "2026 Track",
    status: "pending",
    sourceNote: "Awaiting uploaded result verification."
  }
];

export const seedChatConversations: SeedChatConversation[] = [
  {
    id: "chat_1",
    title: "Harbor XC Team Room",
    type: "team",
    clubId: "club_2",
    createdById: "user_3"
  },
  {
    id: "chat_2",
    title: "Recruiting Conversation: Casey + PCU",
    type: "recruiting",
    clubId: "club_2",
    createdById: "user_3"
  }
];

export const seedChatParticipants: SeedChatParticipant[] = [
  { conversationId: "chat_1", userId: "user_3", role: "coach", lastReadAt: "2026-04-05T08:30:00.000Z" },
  { conversationId: "chat_1", userId: "user_2", role: "athlete", lastReadAt: "2026-04-05T08:30:00.000Z" },
  { conversationId: "chat_1", userId: "user_1", role: "athlete", lastReadAt: "2026-04-05T08:00:00.000Z" },
  { conversationId: "chat_2", userId: "user_3", role: "coach", lastReadAt: "2026-04-05T10:11:00.000Z" },
  { conversationId: "chat_2", userId: "user_1", role: "recruit", lastReadAt: "2026-04-05T10:05:30.000Z" }
];

export const seedChatMessages: SeedChatMessage[] = [
  {
    id: "message_1",
    conversationId: "chat_1",
    senderId: "user_3",
    body: "Standards packet is live. If you are reaching out to programs this month, keep your verified PBs updated.",
    createdAt: "2026-04-05T08:20:00.000Z"
  },
  {
    id: "message_2",
    conversationId: "chat_2",
    senderId: "user_3",
    body: "Casey, your 1600m mark is now verified. I can share the Pacific Coast standards sheet whenever you are ready.",
    createdAt: "2026-04-05T10:05:00.000Z"
  },
  {
    id: "message_3",
    conversationId: "chat_2",
    senderId: "user_1",
    body: "Perfect. I want to compare the 3200 and 5K standards before I reach out this weekend.",
    createdAt: "2026-04-05T10:11:00.000Z"
  }
];

export const seedBrandDealOpportunities: SeedBrandDealOpportunity[] = [
  {
    id: "deal_1",
    brandName: "Summit Fuel",
    campaignTitle: "Summer Mileage Creator Team",
    summary: "Seeking high-school and college distance athletes who post consistent training content and race-week storytelling.",
    compensation: "$1,500 stipend plus product package",
    deliverables: "6 short-form training posts, 1 race weekend recap, 2 product integrations",
    locationType: "Remote",
    sportFocus: "Track/XC and training lifestyle",
    acceptedRoles: ["High-school distance", "College distance", "Content creators"],
    applicationDeadline: "2026-05-15T23:59:00.000Z",
    status: "open",
    complianceStatus: "approved",
    complianceNotes: "Disclosure required before posting and before payment release.",
    disclosureRequired: true,
    termsVersion: "SUMMIT-S26-v1",
    verifiedOrganization: "Summit Fuel Athletics"
  },
  {
    id: "deal_2",
    createdById: "user_4",
    brandName: "PaceLab",
    campaignTitle: "Elite Build Season Diaries",
    summary: "Looking for post-collegiate and college athletes building toward championship 5K and 10K seasons.",
    compensation: "$3,000 base plus performance bonus",
    deliverables: "Monthly diary video, 4 social posts, 1 community Q&A appearance",
    locationType: "Hybrid",
    sportFocus: "Post-collegiate and collegiate distance",
    acceptedRoles: ["College distance", "Post-collegiate distance", "Cross country"],
    applicationDeadline: "2026-05-30T23:59:00.000Z",
    status: "open",
    complianceStatus: "pending",
    complianceNotes: "Partner review required after final proof submission.",
    disclosureRequired: true,
    termsVersion: "PACELAB-26-v2",
    verifiedOrganization: "PaceLab Performance"
  }
];

export const seedBrandDealApplications: SeedBrandDealApplication[] = [
  {
    id: "deal_app_1",
    opportunityId: "deal_1",
    userId: "user_1",
    pitch: "I post race recaps and training clips weekly, and I can package a summer build series around mileage progression.",
    status: "offered",
    complianceStatus: "approved",
    paymentStatus: "pending",
    offerTermsVersion: "SUMMIT-S26-v1",
    statusNotes: "Offer sent and waiting on athlete acceptance."
  },
  {
    id: "deal_app_2",
    opportunityId: "deal_2",
    userId: "user_1",
    pitch: "I can document a full championship build with training logs, race-week video, and post-race storytelling.",
    status: "proof_submitted",
    complianceStatus: "pending",
    paymentStatus: "scheduled",
    offerTermsVersion: "PACELAB-26-v2",
    athleteAcceptedTermsVersion: "PACELAB-26-v2",
    statusNotes: "Proof packet is waiting on partner review.",
    deliverableProofNote: "Submitted diary clips, caption drafts, and recap assets for approval.",
    deliverableProofFileName: "pacelab-proof-packet.zip",
    deliverableProofMimeType: "application/zip",
    deliverableProofSizeBytes: 9428000,
    acceptedAt: "2026-04-04T18:00:00.000Z"
  }
];

export const seedContentReports: SeedContentReport[] = [
  {
    id: "report_1",
    reporterUserId: "user_1",
    targetType: "social_post",
    targetId: "post_1",
    reason: "Potentially misleading recruiting claim",
    details: "Requesting support review before it gets amplified to more athletes.",
    status: "open"
  }
];
