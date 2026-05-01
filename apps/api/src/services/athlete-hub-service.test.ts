import test from "node:test";
import assert from "node:assert/strict";
import { AthleteHubService } from "./athlete-hub-service.js";
import { prisma } from "../db/client.js";

function createRecruitingProgramRecord(overrides: Record<string, unknown> = {}): any {
  return {
    id: "program-1",
    schoolName: "Pepperdine University",
    level: "college",
    division: "ncaa_d1",
    city: "Malibu",
    state: "CA",
    conference: "WCC",
    website: "https://pepperdinewaves.com",
    coachContactName: "Lauren Floris",
    coachContactEmail: "lauren.floris@pepperdine.edu",
    coachStaffJson: null,
    admissionsContactEmail: "admission@pepperdine.edu",
    crossCountryFocus: "Distance development",
    cultureNote: "Team-first culture",
    rosterSize: 30,
    verificationStatus: "verified",
    sourceCoachId: "coach-1",
    sourceOrganization: "Pepperdine University",
    sourceCoach: {
      displayName: "Lauren Floris"
    },
    catalogSource: "coach_verified",
    club: {
      id: "club-1",
      name: "Pepperdine University"
    },
    standards: [
      {
        id: "standard-1",
        createdAt: new Date("2026-04-12T00:00:00.000Z"),
        updatedAt: new Date("2026-04-12T00:00:00.000Z"),
        programId: "program-1",
        eventName: "1600m",
        mark: "4:20",
        category: "target"
      }
    ],
    bookmarks: [],
    members: [
      {
        id: "member-1",
        displayName: "Athlete Example",
        classYear: "Sophomore",
        hometown: "Malibu, CA",
        eventFocus: "Distance",
        objectiveSummary: "Current distance athlete",
        isCurrentMember: true,
        claimedByUserId: "athlete-1",
        favoriteMovie: null,
        favoriteAthlete: null,
        personalNote: null,
        claimedBy: {
          displayName: "Athlete Example"
        },
        marks: [
          {
            id: "mark-1",
            eventName: "1600m",
            mark: "4:22",
            sourceType: "official_results",
            sourceLabel: "TFRRS",
            sourceUrl: "https://tfrrs.org",
            importedAt: new Date("2026-04-12T00:00:00.000Z")
          }
        ]
      }
    ],
    reviews: [],
    ...overrides
  };
}

test("deleteSocialPost removes the author's own post", async () => {
  const service = new AthleteHubService({} as never, {} as never, {} as never);
  const originalFindUnique = prisma.socialPost.findUnique;
  const originalDelete = prisma.socialPost.delete;
  const deletedIds: string[] = [];

  (prisma.socialPost as any).findUnique = async () => ({
    id: "post-1",
    authorId: "user-1"
  });
  (prisma.socialPost as any).delete = async ({ where }: { where: { id: string } }) => {
    deletedIds.push(where.id);
    return {};
  };

  try {
    await service.deleteSocialPost("user-1", "post-1");
    assert.deepEqual(deletedIds, ["post-1"]);
  } finally {
    (prisma.socialPost as any).findUnique = originalFindUnique;
    (prisma.socialPost as any).delete = originalDelete;
  }
});

test("deleteSocialPost rejects removing someone else's post", async () => {
  const service = new AthleteHubService({} as never, {} as never, {} as never);
  const originalFindUnique = prisma.socialPost.findUnique;
  const originalDelete = prisma.socialPost.delete;
  let deleteCalled = false;

  (prisma.socialPost as any).findUnique = async () => ({
    id: "post-2",
    authorId: "different-user"
  });
  (prisma.socialPost as any).delete = async () => {
    deleteCalled = true;
    return {};
  };

  try {
    await assert.rejects(
      () => service.deleteSocialPost("user-1", "post-2"),
      /You can only remove your own posts\./
    );
    assert.equal(deleteCalled, false);
  } finally {
    (prisma.socialPost as any).findUnique = originalFindUnique;
    (prisma.socialPost as any).delete = originalDelete;
  }
});

test("claimRecruitingProgram promotes an existing program to a coach-managed linked team", async () => {
  const service = new AthleteHubService({} as never, {} as never, {} as never);
  const serviceAny = service as any;
  const originalFindUnique = prisma.collegeProgram.findUnique;
  const originalUpdate = prisma.collegeProgram.update;
  const ensureCalls: Array<Record<string, unknown>> = [];
  const updateCalls: Array<Record<string, unknown>> = [];

  (prisma.collegeProgram as any).findUnique = async () => ({
    id: "program-1",
    level: "college",
    schoolName: "Pepperdine University",
    city: "Malibu",
    crossCountryFocus: "Distance development",
    cultureNote: "Team-first culture",
    sourceCoachId: null,
    clubId: null
  });
  (prisma.collegeProgram as any).update = async (args: Record<string, unknown>) => {
    updateCalls.push(args);
    return {};
  };

  serviceAny.assertVerifiedCoach = async () => ({
    organizationName: "Pepperdine University",
    level: "college"
  });
  serviceAny.ensureProgramClubForCoach = async (input: Record<string, unknown>) => {
    ensureCalls.push(input);
    return "club-1";
  };
  serviceAny.getRecruitingProgramWithRelations = async () =>
    createRecruitingProgramRecord({
      sourceCoachId: "coach-1",
      club: {
        id: "club-1",
        name: "Pepperdine University"
      }
    });

  try {
    const program = await service.claimRecruitingProgram("coach-1", "program-1");
    assert.equal(updateCalls.length, 1);
    assert.equal(ensureCalls.length, 1);
    assert.equal(ensureCalls[0].programId, "program-1");
    assert.equal(program.editableByCoach, true);
    assert.equal(program.claimableByCoach, false);
    assert.equal(program.linkedClubId, "club-1");
    assert.equal(program.providedByOrganization, "Pepperdine University");
  } finally {
    (prisma.collegeProgram as any).findUnique = originalFindUnique;
    (prisma.collegeProgram as any).update = originalUpdate;
  }
});

test("claimProgramMemberProfile links a current claimed athlete into the program club", async () => {
  const service = new AthleteHubService({} as never, {} as never, {} as never);
  const serviceAny = service as any;
  const originalFindUnique = prisma.programMemberProfile.findUnique;
  const originalUpdate = prisma.programMemberProfile.update;
  const membershipCalls: Array<Record<string, unknown>> = [];
  const updateCalls: Array<Record<string, unknown>> = [];

  (prisma.programMemberProfile as any).findUnique = async () => ({
    id: "member-1",
    programId: "program-1",
    claimedByUserId: null,
    eventFocus: "Distance",
    isCurrentMember: true,
    program: {
      clubId: "club-1",
      sourceCoachId: "coach-1",
      schoolName: "Pepperdine University",
      city: "Malibu",
      crossCountryFocus: "Distance development",
      cultureNote: "Team-first culture"
    }
  });
  (prisma.programMemberProfile as any).update = async (args: Record<string, unknown>) => {
    updateCalls.push(args);
    return {};
  };

  serviceAny.ensureClaimedProgramMemberClubMembership = async (input: Record<string, unknown>) => {
    membershipCalls.push(input);
  };
  serviceAny.getRecruitingProgramWithRelations = async () =>
    createRecruitingProgramRecord({
      members: [
        {
          id: "member-1",
          displayName: "Athlete Example",
          classYear: "Sophomore",
          hometown: "Malibu, CA",
          eventFocus: "Distance",
          objectiveSummary: "Current distance athlete",
          isCurrentMember: true,
          claimedByUserId: "athlete-1",
          favoriteMovie: null,
          favoriteAthlete: null,
          personalNote: null,
          claimedBy: {
            displayName: "Athlete Example"
          },
          marks: []
        }
      ]
    });

  try {
    const program = await service.claimProgramMemberProfile("athlete-1", "member-1");
    assert.equal(updateCalls.length, 1);
    assert.equal(membershipCalls.length, 1);
    assert.deepEqual(membershipCalls[0], {
      userId: "athlete-1",
      clubId: "club-1",
      eventFocus: "Distance"
    });
    assert.equal(program.members[0]?.claimStatus, "claimed_by_you");
    assert.equal(program.linkedClubId, "club-1");
  } finally {
    (prisma.programMemberProfile as any).findUnique = originalFindUnique;
    (prisma.programMemberProfile as any).update = originalUpdate;
  }
});

test("submitAssignment persists validated uploads and marks the submission as submitted", async () => {
  const realtimeCalls: Array<{ userIds: string[]; scopes: string[] }> = [];
  const realtimeService = {
    invalidateUsers: (userIds: string[], scopes: string[]) => {
      realtimeCalls.push({ userIds, scopes });
    }
  };
  const service = new AthleteHubService({} as never, realtimeService as never, {} as never);
  const serviceAny = service as any;
  const originalAssignmentFindUnique = prisma.coachAssignment.findUnique;
  const originalSubmissionUpsert = prisma.assignmentSubmission.upsert;
  const originalUploadCreateMany = prisma.assignmentUpload.createMany;
  const originalSubmissionFindUnique = prisma.assignmentSubmission.findUnique;
  const originalSubmissionUpdate = prisma.assignmentSubmission.update;
  const originalAssignmentFindMany = prisma.coachAssignment.findMany;
  const originalMembershipFindMany = prisma.clubMembership.findMany;
  const uploadRows: any[] = [];
  const submissionUpdates: any[] = [];

  (prisma.coachAssignment as any).findUnique = async () => ({
    clubId: "club-1",
    kind: "upload",
    dueAt: new Date("2026-04-15T18:00:00.000Z")
  });
  (prisma.assignmentSubmission as any).upsert = async () => ({
    id: "submission-1",
    notes: "Here is the workout file"
  });
  (prisma.assignmentUpload as any).createMany = async ({ data }: { data: any[] }) => {
    uploadRows.push(...data);
    return { count: data.length };
  };
  (prisma.assignmentSubmission as any).findUnique = async () => ({
    id: "submission-1",
    notes: "Here is the workout file",
    linkedActivities: [],
    uploads: uploadRows
  });
  (prisma.assignmentSubmission as any).update = async (args: any) => {
    submissionUpdates.push(args);
    return {};
  };
  (prisma.coachAssignment as any).findMany = async () => [{ id: "assignment-1" }];
  (prisma.clubMembership as any).findMany = async () => [
    { userId: "user-1" },
    { userId: "coach-1" },
    { userId: "teammate-1" }
  ];

  serviceAny.assertClubMembership = async () => {};
  serviceAny.storageService.validatePreparedUploadReference = async () =>
    "supabase://assignment-uploads/user-1/assignment-1/workout.pdf";
  serviceAny.toAssignmentDomain = async () => ({
    id: "assignment-1",
    recipientCount: 1,
    submissions: [
      {
        id: "submission-1",
        status: "submitted"
      }
    ]
  });

  try {
    const assignment = await service.submitAssignment("user-1", "assignment-1", {
      notes: "Here is the workout file",
      uploads: [
        {
          fileName: "workout.pdf",
          kind: "document",
          mimeType: "application/pdf",
          sizeBytes: 2048,
          storageBucket: "assignment-uploads",
          storageObjectPath: "user-1/assignment-1/workout.pdf"
        }
      ]
    });

    assert.equal(uploadRows.length, 1);
    assert.deepEqual(uploadRows[0], {
      submissionId: "submission-1",
      athleteId: "user-1",
      fileName: "workout.pdf",
      fileUrl: "supabase://assignment-uploads/user-1/assignment-1/workout.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      kind: "document",
      status: "uploaded"
    });
    assert.equal(submissionUpdates.length, 1);
    assert.equal(submissionUpdates[0].data.status, "submitted");
    assert.ok(submissionUpdates[0].data.submittedAt instanceof Date);
    assert.equal(assignment.id, "assignment-1");
    assert.deepEqual(realtimeCalls, [
      {
        userIds: ["user-1", "coach-1", "teammate-1"],
        scopes: ["assignments", "dashboard", "team"]
      }
    ]);
  } finally {
    (prisma.coachAssignment as any).findUnique = originalAssignmentFindUnique;
    (prisma.assignmentSubmission as any).upsert = originalSubmissionUpsert;
    (prisma.assignmentUpload as any).createMany = originalUploadCreateMany;
    (prisma.assignmentSubmission as any).findUnique = originalSubmissionFindUnique;
    (prisma.assignmentSubmission as any).update = originalSubmissionUpdate;
    (prisma.coachAssignment as any).findMany = originalAssignmentFindMany;
    (prisma.clubMembership as any).findMany = originalMembershipFindMany;
  }
});

test("sendChatMessage persists validated attachments against the created message", async () => {
  const notificationService = {
    sendPushToUsers: async () => {}
  };
  const realtimeService = {
    isUserOnline: () => false
  };
  const storageService = {
    validatePreparedChatUploadReference: async () =>
      "supabase://assignment-uploads/user-1/chat/conversation-1/clip.mp4"
  };
  const service = new AthleteHubService(notificationService as never, realtimeService as never, storageService as never);
  const serviceAny = service as any;
  const originalTransaction = prisma.$transaction;
  const originalChatParticipantFindMany = prisma.chatParticipant.findMany;
  const originalConversationFindUnique = prisma.chatConversation.findUnique;
  const attachmentRows: any[] = [];
  const updateCalls: any[] = [];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      chatMessage: {
        create: async () => ({
          id: "message-1"
        }),
        findUniqueOrThrow: async () => ({
          id: "message-1",
          body: "Sent an attachment",
          sender: {
            displayName: "User One"
          },
          attachments: attachmentRows
        })
      },
      chatMessageAttachment: {
        createMany: async ({ data }: { data: any[] }) => {
          attachmentRows.push(...data);
          return { count: data.length };
        }
      },
      chatConversation: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        }
      },
      chatParticipant: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        }
      }
    });
  (prisma.chatParticipant as any).findMany = async () => [{ userId: "user-2" }];
  (prisma.chatConversation as any).findUnique = async () => ({
    title: "Pepperdine Team Chat"
  });

  serviceAny.assertConversationParticipant = async () => {};
  serviceAny.pushConversationSummaries = async () => {};
  serviceAny.toChatMessageDomain = async (message: any) => ({
    id: message.id,
    body: message.body,
    attachments: message.attachments
  });

  try {
    const message = await service.sendChatMessage("user-1", "conversation-1", {
      attachments: [
        {
          fileName: "clip.mp4",
          kind: "video",
          mimeType: "video/mp4",
          sizeBytes: 4096,
          storageBucket: "assignment-uploads",
          storageObjectPath: "user-1/chat/conversation-1/clip.mp4"
        }
      ]
    });

    assert.equal(attachmentRows.length, 1);
    assert.deepEqual(attachmentRows[0], {
      messageId: "message-1",
      uploaderId: "user-1",
      fileName: "clip.mp4",
      fileUrl: "supabase://assignment-uploads/user-1/chat/conversation-1/clip.mp4",
      mimeType: "video/mp4",
      sizeBytes: 4096,
      kind: "video"
    });
    assert.equal(updateCalls.length, 2);
    assert.equal(message.attachments[0]?.fileUrl, "supabase://assignment-uploads/user-1/chat/conversation-1/clip.mp4");
  } finally {
    (prisma as any).$transaction = originalTransaction;
    (prisma.chatParticipant as any).findMany = originalChatParticipantFindMany;
    (prisma.chatConversation as any).findUnique = originalConversationFindUnique;
  }
});

test("toAssignmentDomain exposes reviewedAt for athlete assignment detail", async () => {
  const service = new AthleteHubService({} as never, {} as never, {} as never);
  const serviceAny = service as any;
  serviceAny.getAssignableActivitiesForAssignment = async () => [];

  const assignment = await serviceAny.toAssignmentDomain("athlete-1", {
    id: "assignment-1",
    clubId: "club-1",
    title: "Tempo",
    description: "Run the workout and submit it.",
    dueAt: new Date("2026-04-23T18:00:00.000Z"),
    type: "tempo",
    kind: "training",
    externalUrl: null,
    coachName: "Coach One",
    submissions: [
      {
        id: "submission-1",
        athleteId: "athlete-1",
        notes: "Completed",
        coachReviewNote: "Good work. Keep the cadence up.",
        status: "reviewed",
        reviewedAt: new Date("2026-04-23T19:15:00.000Z"),
        linkedActivities: [],
        excludedActivities: [],
        uploads: []
      }
    ]
  });

  assert.equal(assignment.status, "reviewed");
  assert.equal(assignment.reviewedAt, "2026-04-23T19:15:00.000Z");
  assert.equal(assignment.coachReviewNote, "Good work. Keep the cadence up.");
});
