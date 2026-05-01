import test from "node:test";
import assert from "node:assert/strict";
import { CoachWorkspaceService, getDescendantGroupIds, getGroupLabel } from "./coach-workspace-service.js";
import { prisma } from "../db/client.js";

const groups = [
  { id: "women", name: "Women", parentGroupId: null },
  { id: "pace", name: "Pace Groups", parentGroupId: null },
  { id: "front", name: "Front Pack", parentGroupId: "pace" },
  { id: "support", name: "Support Pack", parentGroupId: "pace" }
];

test("getGroupLabel builds parent and child labels", () => {
  assert.equal(getGroupLabel("front", groups), "Pace Groups / Front Pack");
  assert.equal(getGroupLabel("women", groups), "Women");
});

test("getDescendantGroupIds expands nested groups", () => {
  assert.deepEqual(getDescendantGroupIds("pace", groups).sort(), ["front", "pace", "support"]);
});

test("createAssignment expands nested groups and counts unique recipients", async () => {
  const realtimeCalls: Array<{ userIds: string[]; scopes: string[] }> = [];
  const realtimeService = {
    invalidateUsers: (userIds: string[], scopes: string[]) => {
      realtimeCalls.push({ userIds, scopes });
    }
  };
  const service = new CoachWorkspaceService(realtimeService as never);
  const serviceAny = service as any;
  const originalMembershipFindMany = prisma.clubMembership.findMany;
  const originalGroupFindMany = prisma.coachGroup.findMany;
  const originalAssignmentCreate = prisma.coachAssignment.create;
  const originalUserFindUnique = prisma.user.findUnique;

  (prisma.clubMembership as any).findMany = async () => [
    {
      id: "membership-owner",
      userId: "coach-1",
      user: { displayName: "Coach Example" },
      coachGroupMemberships: []
    },
    {
      id: "membership-front",
      userId: "athlete-front",
      user: { displayName: "Front Athlete" },
      coachGroupMemberships: [{ groupId: "front" }]
    },
    {
      id: "membership-support",
      userId: "athlete-support",
      user: { displayName: "Support Athlete" },
      coachGroupMemberships: [{ groupId: "support" }]
    },
    {
      id: "membership-direct",
      userId: "athlete-direct",
      user: { displayName: "Direct Athlete" },
      coachGroupMemberships: []
    }
  ];
  (prisma.coachGroup as any).findMany = async () => groups;
  (prisma.user as any).findUnique = async () => ({ displayName: "Coach Example" });
  (prisma.coachAssignment as any).create = async ({ data }: any) => ({
    id: "assignment-1",
    title: data.title,
    description: data.description,
    dueAt: data.dueAt,
    type: data.type,
    kind: data.kind,
    externalUrl: data.externalUrl ?? null,
    submissions: data.submissions.create.map((submission: any) => ({
      athlete: {
        displayName:
          submission.athleteId === "athlete-front"
            ? "Front Athlete"
            : submission.athleteId === "athlete-support"
              ? "Support Athlete"
              : "Direct Athlete"
      }
    }))
  });

  serviceAny.assertCoachAccess = async () => {};

  try {
    const assignment = await service.createAssignment("coach-1", "club-1", {
      title: "Tempo Block",
      description: "Team tempo session",
      dueAt: "2026-04-15T18:00:00.000Z",
      type: "tempo",
      kind: "training",
      selectedAll: false,
      selectedGroupIds: ["pace"],
      selectedMemberIds: ["athlete-direct"]
    });

    assert.equal(assignment.recipientCount, 3);
    assert.deepEqual(assignment.targetLabels, [
      "Pace Groups",
      "Direct Athlete"
    ]);
    assert.deepEqual(realtimeCalls, [
      {
        userIds: ["coach-1", "athlete-front", "athlete-support", "athlete-direct"],
        scopes: ["assignments", "dashboard", "team"]
      }
    ]);
    assert.deepEqual(assignment.submissionSummaries, []);
  } finally {
    (prisma.clubMembership as any).findMany = originalMembershipFindMany;
    (prisma.coachGroup as any).findMany = originalGroupFindMany;
    (prisma.coachAssignment as any).create = originalAssignmentCreate;
    (prisma.user as any).findUnique = originalUserFindUnique;
  }
});

test("toggleMemberGroup adds and removes one group without affecting other memberships", async () => {
  const service = new CoachWorkspaceService();
  const serviceAny = service as any;
  const originalMembershipFindUnique = prisma.clubMembership.findUnique;
  const originalGroupFindFirst = prisma.coachGroup.findFirst;
  const originalCoachGroupMembershipFindUnique = prisma.coachGroupMembership.findUnique;
  const originalCoachGroupMembershipCreate = prisma.coachGroupMembership.create;
  const originalCoachGroupMembershipDelete = prisma.coachGroupMembership.delete;
  const createdMemberships: any[] = [];
  const deletedMemberships: any[] = [];
  const existingMembershipKeys = new Set<string>(["front:membership-1"]);

  (prisma.clubMembership as any).findUnique = async () => ({
    id: "membership-1",
    userId: "athlete-1"
  });
  (prisma.coachGroup as any).findFirst = async ({ where }: any) => ({
    id: where.id,
    clubId: "club-1"
  });
  (prisma.coachGroupMembership as any).findUnique = async ({ where }: any) => {
    const key = `${where.groupId_clubMembershipId.groupId}:${where.groupId_clubMembershipId.clubMembershipId}`;
    return existingMembershipKeys.has(key) ? { id: key } : null;
  };
  (prisma.coachGroupMembership as any).create = async ({ data }: any) => {
    const key = `${data.groupId}:${data.clubMembershipId}`;
    existingMembershipKeys.add(key);
    createdMemberships.push(data);
    return data;
  };
  (prisma.coachGroupMembership as any).delete = async ({ where }: any) => {
    const key = `${where.groupId_clubMembershipId.groupId}:${where.groupId_clubMembershipId.clubMembershipId}`;
    existingMembershipKeys.delete(key);
    deletedMemberships.push(where);
    return {};
  };

  serviceAny.assertCoachAccess = async () => {};

  try {
    await service.toggleMemberGroup("coach-1", "club-1", "athlete-1", "support");
    assert.deepEqual(createdMemberships, [
      {
        groupId: "support",
        clubMembershipId: "membership-1"
      }
    ]);
    assert.equal(existingMembershipKeys.has("front:membership-1"), true);
    assert.equal(existingMembershipKeys.has("support:membership-1"), true);

    await service.toggleMemberGroup("coach-1", "club-1", "athlete-1", "support");
    assert.deepEqual(deletedMemberships, [
      {
        groupId_clubMembershipId: {
          groupId: "support",
          clubMembershipId: "membership-1"
        }
      }
    ]);
    assert.equal(existingMembershipKeys.has("front:membership-1"), true);
    assert.equal(existingMembershipKeys.has("support:membership-1"), false);
  } finally {
    (prisma.clubMembership as any).findUnique = originalMembershipFindUnique;
    (prisma.coachGroup as any).findFirst = originalGroupFindFirst;
    (prisma.coachGroupMembership as any).findUnique = originalCoachGroupMembershipFindUnique;
    (prisma.coachGroupMembership as any).create = originalCoachGroupMembershipCreate;
    (prisma.coachGroupMembership as any).delete = originalCoachGroupMembershipDelete;
  }
});

test("createAssignment deduplicates athletes reachable through overlapping groups and direct selection", async () => {
  const realtimeCalls: Array<{ userIds: string[]; scopes: string[] }> = [];
  const realtimeService = {
    invalidateUsers: (userIds: string[], scopes: string[]) => {
      realtimeCalls.push({ userIds, scopes });
    }
  };
  const service = new CoachWorkspaceService(realtimeService as never);
  const serviceAny = service as any;
  const originalMembershipFindMany = prisma.clubMembership.findMany;
  const originalGroupFindMany = prisma.coachGroup.findMany;
  const originalAssignmentCreate = prisma.coachAssignment.create;
  const originalUserFindUnique = prisma.user.findUnique;
  let createdSubmissionIds: string[] = [];

  (prisma.clubMembership as any).findMany = async () => [
    {
      id: "membership-owner",
      userId: "coach-1",
      user: { displayName: "Coach Example" },
      coachGroupMemberships: []
    },
    {
      id: "membership-overlap",
      userId: "athlete-overlap",
      user: { displayName: "Overlap Athlete" },
      coachGroupMemberships: [{ groupId: "pace" }, { groupId: "front" }]
    },
    {
      id: "membership-support",
      userId: "athlete-support",
      user: { displayName: "Support Athlete" },
      coachGroupMemberships: [{ groupId: "support" }]
    }
  ];
  (prisma.coachGroup as any).findMany = async () => groups;
  (prisma.user as any).findUnique = async () => ({ displayName: "Coach Example" });
  (prisma.coachAssignment as any).create = async ({ data }: any) => {
    createdSubmissionIds = data.submissions.create.map((submission: any) => submission.athleteId);
    return {
      id: "assignment-2",
      title: data.title,
      description: data.description,
      dueAt: data.dueAt,
      type: data.type,
      kind: data.kind,
      externalUrl: data.externalUrl ?? null,
      submissions: createdSubmissionIds.map((athleteId) => ({
        athlete: {
          displayName: athleteId === "athlete-overlap" ? "Overlap Athlete" : "Support Athlete"
        }
      }))
    };
  };

  serviceAny.assertCoachAccess = async () => {};

  try {
    const assignment = await service.createAssignment("coach-1", "club-1", {
      title: "Overlap Session",
      description: "Parent and child groups both selected",
      dueAt: "2026-04-16T18:00:00.000Z",
      type: "tempo",
      kind: "training",
      selectedAll: false,
      selectedGroupIds: ["pace", "front"],
      selectedMemberIds: ["athlete-overlap"]
    });

    assert.deepEqual(createdSubmissionIds.sort(), ["athlete-overlap", "athlete-support"]);
    assert.equal(assignment.recipientCount, 2);
    assert.deepEqual(assignment.targetLabels, [
      "Pace Groups",
      "Pace Groups / Front Pack",
      "Overlap Athlete"
    ]);
    assert.deepEqual(realtimeCalls, [
      {
        userIds: ["coach-1", "athlete-overlap", "athlete-support"],
        scopes: ["assignments", "dashboard", "team"]
      }
    ]);
    assert.deepEqual(assignment.submissionSummaries, []);
  } finally {
    (prisma.clubMembership as any).findMany = originalMembershipFindMany;
    (prisma.coachGroup as any).findMany = originalGroupFindMany;
    (prisma.coachAssignment as any).create = originalAssignmentCreate;
    (prisma.user as any).findUnique = originalUserFindUnique;
  }
});

test("reviewAssignmentSubmission marks submitted work as reviewed and invalidates coach and athlete devices", async () => {
  const realtimeCalls: Array<{ userIds: string[]; scopes: string[] }> = [];
  const realtimeService = {
    invalidateUsers: (userIds: string[], scopes: string[]) => {
      realtimeCalls.push({ userIds, scopes });
    }
  };
  const service = new CoachWorkspaceService(realtimeService as never);
  const serviceAny = service as any;
  const originalAssignmentFindFirst = prisma.coachAssignment.findFirst;
  const originalAssignmentFindFirstOrThrow = prisma.coachAssignment.findFirstOrThrow;
  const originalSubmissionUpdate = prisma.assignmentSubmission.update;
  const originalGroupFindMany = prisma.coachGroup.findMany;
  const updatedRows: any[] = [];

  const assignmentRow = {
    id: "assignment-1",
    title: "Tempo Block",
    description: "Team tempo session",
    dueAt: new Date("2026-04-15T18:00:00.000Z"),
    type: "tempo",
    kind: "training",
    externalUrl: null,
    assignAllMembers: false,
    targetGroups: [{ groupId: "pace", group: { id: "pace", name: "Pace Groups", parentGroupId: null } }],
    targetMembers: [],
    submissions: [
      {
        athleteId: "athlete-submitted",
        status: "submitted",
        submittedAt: new Date("2026-04-15T17:00:00.000Z"),
        reviewedAt: null,
        coachReviewNote: null,
        athlete: {
          id: "athlete-submitted",
          displayName: "Submitted Athlete"
        }
      },
      {
        athleteId: "athlete-pending",
        status: "assigned",
        submittedAt: null,
        reviewedAt: null,
        coachReviewNote: null,
        athlete: {
          id: "athlete-pending",
          displayName: "Pending Athlete"
        }
      }
    ]
  };

  (prisma.coachAssignment as any).findFirst = async () => assignmentRow;
  (prisma.coachAssignment as any).findFirstOrThrow = async () => ({
    ...assignmentRow,
    submissions: [
      {
        athleteId: "athlete-submitted",
        status: "reviewed",
        submittedAt: new Date("2026-04-15T17:00:00.000Z"),
        reviewedAt: new Date("2026-04-15T18:30:00.000Z"),
        coachReviewNote: "Strong follow-through. Keep the last rep smoother.",
        athlete: {
          id: "athlete-submitted",
          displayName: "Submitted Athlete"
        }
      },
      assignmentRow.submissions[1]
    ]
  });
  (prisma.assignmentSubmission as any).update = async (args: any) => {
    updatedRows.push(args);
    return {};
  };
  (prisma.coachGroup as any).findMany = async () => groups;

  serviceAny.assertCoachAccess = async () => {};

  try {
    const assignment = await service.reviewAssignmentSubmission(
      "coach-1",
      "club-1",
      "assignment-1",
      "athlete-submitted",
      "Strong follow-through. Keep the last rep smoother."
    );

    assert.equal(updatedRows.length, 1);
    assert.equal(updatedRows[0].data.status, "reviewed");
    assert.ok(updatedRows[0].data.reviewedAt instanceof Date);
    assert.equal(updatedRows[0].data.coachReviewNote, "Strong follow-through. Keep the last rep smoother.");
    assert.equal(assignment.completedAthleteNames[0], "Submitted Athlete");
    assert.deepEqual(assignment.submissionSummaries, [
      {
        athleteId: "athlete-submitted",
        athleteName: "Submitted Athlete",
        status: "reviewed",
        submittedAt: "2026-04-15T17:00:00.000Z",
        reviewedAt: "2026-04-15T18:30:00.000Z",
        coachReviewNote: "Strong follow-through. Keep the last rep smoother."
      },
      {
        athleteId: "athlete-pending",
        athleteName: "Pending Athlete",
        status: "assigned",
        submittedAt: undefined,
        reviewedAt: undefined,
        coachReviewNote: undefined
      }
    ]);
    assert.deepEqual(realtimeCalls, [
      {
        userIds: ["coach-1", "athlete-submitted", "athlete-pending"],
        scopes: ["assignments", "dashboard", "team"]
      }
    ]);
  } finally {
    (prisma.coachAssignment as any).findFirst = originalAssignmentFindFirst;
    (prisma.coachAssignment as any).findFirstOrThrow = originalAssignmentFindFirstOrThrow;
    (prisma.assignmentSubmission as any).update = originalSubmissionUpdate;
    (prisma.coachGroup as any).findMany = originalGroupFindMany;
  }
});

test("updateMemberNotes persists coach notes with recency metadata", async () => {
  const service = new CoachWorkspaceService();
  const originalMembershipFindUnique = prisma.clubMembership.findUnique;
  const originalMembershipUpdate = prisma.clubMembership.update;
  const originalGroupFindMany = prisma.coachGroup.findMany;
  const originalActivityAggregate = prisma.activity.aggregate;

  (prisma.clubMembership as any).findUnique = async ({ where }: any) => {
    if (where.clubId_userId.userId === "coach-1") {
      return {
        id: "membership-coach",
        clubId: "club-1",
        userId: "coach-1",
        role: "owner"
      };
    }

    return {
      id: "membership-athlete",
      clubId: "club-1",
      userId: "athlete-1",
      role: "member",
      disciplineRole: "cross_country",
      coachGroupMemberships: [{ groupId: "front" }],
      user: {
        displayName: "Avery Runner",
        homeCity: "Boulder",
        weeklyMileageTarget: 42
      },
      coachNotesUpdatedByUser: {
        displayName: "Coach Example"
      }
    };
  };
  (prisma.clubMembership as any).update = async () => ({
    id: "membership-athlete",
    clubId: "club-1",
    userId: "athlete-1",
    role: "member",
    disciplineRole: "cross_country",
    coachNotes: "Needs calf check after Thursday session.",
    coachNotesUpdatedAt: new Date("2026-04-20T22:00:00.000Z"),
    coachGroupMemberships: [{ groupId: "front" }],
    user: {
      displayName: "Avery Runner",
      homeCity: "Boulder",
      weeklyMileageTarget: 42
    },
    coachNotesUpdatedByUser: {
      displayName: "Coach Example"
    }
  });
  (prisma.coachGroup as any).findMany = async () => groups;
  (prisma.activity as any).aggregate = async () => ({
    _sum: {
      distanceMeters: 16093.4
    }
  });

  try {
    const member = await service.updateMemberNotes("coach-1", "club-1", "athlete-1", {
      coachNotes: "Needs calf check after Thursday session."
    });

    assert.deepEqual(member, {
      userId: "athlete-1",
      displayName: "Avery Runner",
      homeCity: "Boulder",
      membershipRole: "member",
      discipline: "cross_country",
      weeklyMileageMiles: 10,
      groupIds: ["front"],
      groupLabels: ["Pace Groups / Front Pack"],
      coachNotes: "Needs calf check after Thursday session.",
      coachNotesUpdatedAt: "2026-04-20T22:00:00.000Z",
      coachNotesUpdatedByLabel: "Coach Example"
    });
  } finally {
    (prisma.clubMembership as any).findUnique = originalMembershipFindUnique;
    (prisma.clubMembership as any).update = originalMembershipUpdate;
    (prisma.coachGroup as any).findMany = originalGroupFindMany;
    (prisma.activity as any).aggregate = originalActivityAggregate;
  }
});
