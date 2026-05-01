import type {
  CoachAssignment,
  CoachAssignmentSubmissionSummary,
  CoachAssignmentPlan,
  CoachDisciplineRole,
  CoachGroupSummary,
  CoachInviteSummary,
  CoachRosterMember,
  CoachWorkspace
} from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { realtimeService as sharedRealtimeService, RealtimeService } from "./realtime-service.js";

type CreateCoachGroupInput = {
  name: string;
  parentGroupId?: string;
};

type CreateCoachInviteInput = {
  athleteName: string;
  contact: string;
  groupIds: string[];
};

type CreateCoachAssignmentInput = {
  title: string;
  description: string;
  dueAt: string;
  type: CoachAssignment["type"];
  kind: CoachAssignment["kind"];
  externalUrl?: string;
  selectedAll: boolean;
  selectedGroupIds: string[];
  selectedMemberIds: string[];
};

type UpdateCoachMemberNotesInput = {
  coachNotes: string;
};

export function formatCoachDisciplineRole(role: CoachDisciplineRole): string {
  return role.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getGroupLabel(
  groupId: string,
  groups: Array<{ id: string; name: string; parentGroupId: string | null }>
): string | undefined {
  const path: string[] = [];
  let current: { id: string; name: string; parentGroupId: string | null } | undefined = groups.find(
    (group) => group.id === groupId
  );

  while (current) {
    path.unshift(current.name);
    const parentGroupId = current.parentGroupId;
    current = parentGroupId ? groups.find((group) => group.id === parentGroupId) : undefined;
  }

  return path.length ? path.join(" / ") : undefined;
}

export function getDescendantGroupIds(
  groupId: string,
  groups: Array<{ id: string; parentGroupId: string | null }>
): string[] {
  const descendants = new Set<string>([groupId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const group of groups) {
      if (group.parentGroupId && descendants.has(group.parentGroupId) && !descendants.has(group.id)) {
        descendants.add(group.id);
        changed = true;
      }
    }
  }

  return [...descendants];
}

export class CoachWorkspaceService {
  constructor(private readonly realtimeService: RealtimeService = sharedRealtimeService) {}

  async getWorkspace(userId: string, clubId: string): Promise<CoachWorkspace> {
    await this.assertCoachAccess(userId, clubId);

    const [groups, memberships, invites, assignments] = await Promise.all([
      prisma.coachGroup.findMany({
        where: { clubId },
        orderBy: [{ parentGroupId: "asc" }, { name: "asc" }]
      }),
      prisma.clubMembership.findMany({
        where: { clubId },
        include: {
          user: {
            select: {
              displayName: true,
              homeCity: true,
              weeklyMileageTarget: true
            }
          },
          coachNotesUpdatedByUser: {
            select: {
              displayName: true
            }
          },
          coachGroupMemberships: true
        },
        orderBy: [{ role: "asc" }, { user: { displayName: "asc" } }]
      }),
      prisma.coachInvite.findMany({
        where: { clubId },
        include: {
          groupTargets: {
            include: {
              group: true
            }
          }
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.coachAssignment.findMany({
        where: { clubId },
        include: {
          submissions: {
            include: {
              athlete: {
                select: {
                  id: true,
                  displayName: true
                }
              }
            }
          },
          targetGroups: {
            include: {
              group: true
            }
          },
          targetMembers: {
            include: {
              clubMembership: {
                include: {
                  user: {
                    select: {
                      displayName: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }]
      })
    ]);

    const now = new Date();
    const mileageStart = new Date(now);
    mileageStart.setDate(mileageStart.getDate() - 7);
    const weeklyActivities = await prisma.activity.groupBy({
      by: ["userId"],
      where: {
        userId: { in: memberships.map((membership) => membership.userId) },
        startedAt: {
          gte: mileageStart,
          lte: now
        }
      },
      _sum: {
        distanceMeters: true
      }
    });
    const mileageByUserId = new Map(
      weeklyActivities.map((entry) => [entry.userId, Math.round(((entry._sum.distanceMeters ?? 0) / 1609.34) * 10) / 10])
    );

    const groupSummaries: CoachGroupSummary[] = groups.map((group) => ({
      id: group.id,
      name: group.name,
      label: getGroupLabel(group.id, groups) ?? group.name,
      parentGroupId: group.parentGroupId ?? undefined
    }));

    const rosterMembers: CoachRosterMember[] = memberships.map((membership) => {
      const groupIds = membership.coachGroupMemberships.map((groupMembership) => groupMembership.groupId);
      return {
        userId: membership.userId,
        displayName: membership.user.displayName,
        homeCity: membership.user.homeCity,
        membershipRole: membership.role,
        discipline: membership.disciplineRole,
        weeklyMileageMiles: mileageByUserId.get(membership.userId) ?? membership.user.weeklyMileageTarget,
        groupIds,
        groupLabels: groupIds
          .map((groupId) => getGroupLabel(groupId, groups))
          .filter((label): label is string => Boolean(label)),
        coachNotes: membership.coachNotes ?? undefined,
        coachNotesUpdatedAt: membership.coachNotesUpdatedAt?.toISOString(),
        coachNotesUpdatedByLabel: membership.coachNotesUpdatedByUser?.displayName ?? undefined
      };
    });

    const inviteSummaries: CoachInviteSummary[] = invites.map((invite) => {
      const groupIds = invite.groupTargets.map((groupTarget) => groupTarget.groupId);
      return {
        id: invite.id,
        athleteName: invite.athleteName,
        contact: invite.contact,
        groupIds,
        groupLabels: groupIds
          .map((groupId) => getGroupLabel(groupId, groups))
          .filter((label): label is string => Boolean(label)),
        createdAt: invite.createdAt.toISOString()
      };
    });

    const assignmentPlans: CoachAssignmentPlan[] = assignments.map((assignment) =>
      this.mapAssignmentPlan(assignment, groups)
    );

    return {
      groups: groupSummaries,
      invites: inviteSummaries,
      rosterMembers,
      assignments: assignmentPlans
    };
  }

  async createGroup(userId: string, clubId: string, input: CreateCoachGroupInput): Promise<CoachGroupSummary> {
    await this.assertCoachAccess(userId, clubId);
    const parentGroupId = input.parentGroupId?.trim() || undefined;

    if (parentGroupId) {
      const parentGroup = await prisma.coachGroup.findFirst({
        where: {
          id: parentGroupId,
          clubId
        }
      });

      if (!parentGroup) {
        throw new Error("Parent group not found.");
      }
    }

    const group = await prisma.coachGroup.create({
      data: {
        clubId,
        name: input.name.trim(),
        parentGroupId,
        createdByUserId: userId
      }
    });
    const groups = await prisma.coachGroup.findMany({
      where: { clubId },
      select: {
        id: true,
        name: true,
        parentGroupId: true
      }
    });

    return {
      id: group.id,
      name: group.name,
      label: getGroupLabel(group.id, groups) ?? group.name,
      parentGroupId: group.parentGroupId ?? undefined
    };
  }

  async toggleMemberGroup(userId: string, clubId: string, memberUserId: string, groupId: string): Promise<void> {
    await this.assertCoachAccess(userId, clubId);

    const membership = await prisma.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId: memberUserId
        }
      }
    });
    if (!membership) {
      throw new Error("Club member not found.");
    }

    const group = await prisma.coachGroup.findFirst({
      where: {
        id: groupId,
        clubId
      }
    });
    if (!group) {
      throw new Error("Coach group not found.");
    }

    const existingMembership = await prisma.coachGroupMembership.findUnique({
      where: {
        groupId_clubMembershipId: {
          groupId,
          clubMembershipId: membership.id
        }
      }
    });

    if (existingMembership) {
      await prisma.coachGroupMembership.delete({
        where: {
          groupId_clubMembershipId: {
            groupId,
            clubMembershipId: membership.id
          }
        }
      });
      return;
    }

    await prisma.coachGroupMembership.create({
      data: {
        groupId,
        clubMembershipId: membership.id
      }
    });
  }

  async createInvite(userId: string, clubId: string, input: CreateCoachInviteInput): Promise<CoachInviteSummary> {
    await this.assertCoachAccess(userId, clubId);

    const groups = await prisma.coachGroup.findMany({
      where: {
        clubId,
        id: {
          in: input.groupIds
        }
      },
      select: {
        id: true,
        name: true,
        parentGroupId: true
      }
    });

    if (groups.length !== input.groupIds.length) {
      throw new Error("One or more coach groups were not found.");
    }

    const invite = await prisma.coachInvite.create({
      data: {
        clubId,
        createdByUserId: userId,
        athleteName: input.athleteName.trim(),
        contact: input.contact.trim(),
        groupTargets: {
          create: input.groupIds.map((groupId) => ({
            groupId
          }))
        }
      },
      include: {
        groupTargets: true
      }
    });

    return {
      id: invite.id,
      athleteName: invite.athleteName,
      contact: invite.contact,
      groupIds: invite.groupTargets.map((groupTarget) => groupTarget.groupId),
      groupLabels: invite.groupTargets
        .map((groupTarget) => getGroupLabel(groupTarget.groupId, groups))
        .filter((label): label is string => Boolean(label)),
      createdAt: invite.createdAt.toISOString()
    };
  }

  async createAssignment(userId: string, clubId: string, input: CreateCoachAssignmentInput): Promise<CoachAssignmentPlan> {
    await this.assertCoachAccess(userId, clubId);

    const memberships = await prisma.clubMembership.findMany({
      where: { clubId },
      include: {
        user: {
          select: {
            displayName: true
          }
        },
        coachGroupMemberships: true
      }
    });
    const groups = await prisma.coachGroup.findMany({
      where: { clubId },
      select: {
        id: true,
        name: true,
        parentGroupId: true
      }
    });

    const recipientMemberships = this.resolveAssignmentRecipients(memberships, groups, input);
    if (!recipientMemberships.length) {
      throw new Error("Select at least one athlete or group before creating the assignment.");
    }

    const dueAt = new Date(input.dueAt);
    if (Number.isNaN(dueAt.getTime())) {
      throw new Error("Enter a valid assignment due date.");
    }

    const assignment = await prisma.coachAssignment.create({
      data: {
        clubId,
        title: input.title.trim(),
        description: input.description.trim(),
        dueAt,
        type: input.type,
        kind: input.kind,
        externalUrl: input.externalUrl?.trim() || undefined,
        coachName: await this.getCoachLabel(userId),
        createdByUserId: userId,
        assignAllMembers: input.selectedAll,
        submissions: {
          create: recipientMemberships.map((membership) => ({
            athleteId: membership.userId,
            status: "assigned"
          }))
        },
        targetGroups: {
          create: input.selectedAll
            ? []
            : input.selectedGroupIds.map((groupId) => ({
                groupId
              }))
        },
        targetMembers: {
          create: input.selectedAll
            ? []
            : input.selectedMemberIds
                .map((memberUserId) => memberships.find((membership) => membership.userId === memberUserId))
                .filter((membership): membership is (typeof memberships)[number] => Boolean(membership))
                .map((membership) => ({
                  clubMembershipId: membership.id
                }))
        }
      },
      include: {
        submissions: {
          include: {
            athlete: {
              select: {
                id: true,
                displayName: true
              }
            }
          }
        }
      }
    });

    const targetLabels = input.selectedAll
      ? ["Entire Team"]
      : [
          ...input.selectedGroupIds
            .map((groupId) => getGroupLabel(groupId, groups))
            .filter((label): label is string => Boolean(label)),
          ...input.selectedMemberIds
            .map((memberUserId) => memberships.find((membership) => membership.userId === memberUserId)?.user.displayName)
            .filter((label): label is string => Boolean(label))
        ];

    this.realtimeService.invalidateUsers(
      memberships.map((membership) => membership.userId),
      ["assignments", "dashboard", "team"]
    );

    return {
      id: assignment.id,
      title: assignment.title,
      description: assignment.description,
      dueAt: assignment.dueAt.toISOString(),
      type: assignment.type,
      kind: assignment.kind,
      targetLabels,
      recipientCount: assignment.submissions.length,
      completedAthleteNames: [],
      submissionSummaries: [],
      externalUrl: assignment.externalUrl ?? undefined
    };
  }

  async reviewAssignmentSubmission(
    userId: string,
    clubId: string,
    assignmentId: string,
    athleteId: string,
    coachReviewNote?: string
  ): Promise<CoachAssignmentPlan> {
    await this.assertCoachAccess(userId, clubId);

    const assignment = await prisma.coachAssignment.findFirst({
      where: {
        id: assignmentId,
        clubId
      },
      include: {
        submissions: {
          include: {
            athlete: {
              select: {
                id: true,
                displayName: true
              }
            }
          }
        },
        targetGroups: {
          include: {
            group: true
          }
        },
        targetMembers: {
          include: {
            clubMembership: {
              include: {
                user: {
                  select: {
                    displayName: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!assignment) {
      throw new Error("Assignment not found.");
    }

    const submission = assignment.submissions.find((entry) => entry.athleteId === athleteId);

    if (!submission) {
      throw new Error("Assignment submission not found for that athlete.");
    }

    if (submission.status !== "submitted" && submission.status !== "reviewed") {
      throw new Error("Only submitted assignment work can be marked as reviewed.");
    }

    await prisma.assignmentSubmission.update({
      where: {
        assignmentId_athleteId: {
          assignmentId,
          athleteId
        }
      },
      data: {
        status: "reviewed",
        reviewedAt: new Date(),
        coachReviewNote: coachReviewNote?.trim() ? coachReviewNote.trim() : null,
        submittedAt: submission.submittedAt ?? new Date()
      }
    });

    const groups = await prisma.coachGroup.findMany({
      where: { clubId },
      select: {
        id: true,
        name: true,
        parentGroupId: true
      }
    });
    const refreshedAssignment = await prisma.coachAssignment.findFirstOrThrow({
      where: {
        id: assignmentId,
        clubId
      },
      include: {
        submissions: {
          include: {
            athlete: {
              select: {
                id: true,
                displayName: true
              }
            }
          }
        },
        targetGroups: {
          include: {
            group: true
          }
        },
        targetMembers: {
          include: {
            clubMembership: {
              include: {
                user: {
                  select: {
                    displayName: true
                  }
                }
              }
            }
          }
        }
      }
    });

    this.realtimeService.invalidateUsers(
      [...new Set([userId, ...assignment.submissions.map((entry) => entry.athleteId)])],
      ["assignments", "dashboard", "team"]
    );

    return this.mapAssignmentPlan(refreshedAssignment, groups);
  }

  async updateMemberNotes(
    userId: string,
    clubId: string,
    memberUserId: string,
    input: UpdateCoachMemberNotesInput
  ): Promise<CoachRosterMember> {
    await this.assertCoachAccess(userId, clubId);

    const membership = await prisma.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId: memberUserId
        }
      },
      include: {
        user: {
          select: {
            displayName: true,
            homeCity: true,
            weeklyMileageTarget: true
          }
        },
        coachNotesUpdatedByUser: {
          select: {
            displayName: true
          }
        },
        coachGroupMemberships: true
      }
    });

    if (!membership) {
      throw new Error("Club member not found.");
    }

    const normalizedNotes = input.coachNotes.trim();
    const updatedMembership = await prisma.clubMembership.update({
      where: {
        id: membership.id
      },
      data: {
        coachNotes: normalizedNotes || null,
        coachNotesUpdatedAt: normalizedNotes ? new Date() : null,
        coachNotesUpdatedByUserId: normalizedNotes ? userId : null
      },
      include: {
        user: {
          select: {
            displayName: true,
            homeCity: true,
            weeklyMileageTarget: true
          }
        },
        coachNotesUpdatedByUser: {
          select: {
            displayName: true
          }
        },
        coachGroupMemberships: true
      }
    });
    const groups = await prisma.coachGroup.findMany({
      where: { clubId },
      select: {
        id: true,
        name: true,
        parentGroupId: true
      }
    });
    const now = new Date();
    const mileageStart = new Date(now);
    mileageStart.setDate(mileageStart.getDate() - 7);
    const weeklyMileage = await prisma.activity.aggregate({
      where: {
        userId: memberUserId,
        startedAt: {
          gte: mileageStart,
          lte: now
        }
      },
      _sum: {
        distanceMeters: true
      }
    });
    const groupIds = updatedMembership.coachGroupMemberships.map((groupMembership) => groupMembership.groupId);

    return {
      userId: updatedMembership.userId,
      displayName: updatedMembership.user.displayName,
      homeCity: updatedMembership.user.homeCity,
      membershipRole: updatedMembership.role,
      discipline: updatedMembership.disciplineRole,
      weeklyMileageMiles:
        Math.round((((weeklyMileage._sum.distanceMeters ?? 0) / 1609.34) * 10)) / 10 ||
        updatedMembership.user.weeklyMileageTarget,
      groupIds,
      groupLabels: groupIds
        .map((groupId) => getGroupLabel(groupId, groups))
        .filter((label): label is string => Boolean(label)),
      coachNotes: updatedMembership.coachNotes ?? undefined,
      coachNotesUpdatedAt: updatedMembership.coachNotesUpdatedAt?.toISOString(),
      coachNotesUpdatedByLabel: updatedMembership.coachNotesUpdatedByUser?.displayName ?? undefined
    };
  }

  private resolveAssignmentRecipients(
    memberships: Array<{
      id: string;
      userId: string;
      coachGroupMemberships: Array<{ groupId: string }>;
      user: { displayName: string };
    }>,
    groups: Array<{ id: string; name: string; parentGroupId: string | null }>,
    input: CreateCoachAssignmentInput
  ) {
    if (input.selectedAll) {
      return memberships;
    }

    const selectedGroupIds = new Set(input.selectedGroupIds.flatMap((groupId) => getDescendantGroupIds(groupId, groups)));
    const selectedMemberIds = new Set(input.selectedMemberIds);

    return memberships.filter(
      (membership) =>
        selectedMemberIds.has(membership.userId) ||
        membership.coachGroupMemberships.some((groupMembership) => selectedGroupIds.has(groupMembership.groupId))
    );
  }

  private async assertCoachAccess(userId: string, clubId: string): Promise<void> {
    const membership = await prisma.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId
        }
      }
    });

    if (!membership) {
      throw new Error("You must belong to this team to manage coach workspace data.");
    }

    if (membership.role === "owner") {
      return;
    }

    const coachVerification = await prisma.coachVerification.findUnique({
      where: {
        userId
      },
      select: {
        status: true
      }
    });

    if (coachVerification?.status !== "verified") {
      throw new Error("Only verified coaches or team owners can manage the coach workspace.");
    }
  }

  private async getCoachLabel(userId: string): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true }
    });

    return user?.displayName ?? "Coach";
  }

  private mapAssignmentPlan(
    assignment: {
      id: string;
      title: string;
      description: string;
      dueAt: Date;
      type: CoachAssignment["type"];
      kind: CoachAssignment["kind"];
      externalUrl: string | null;
      assignAllMembers?: boolean;
      submissions: Array<{
        athleteId: string;
        status: "assigned" | "in_progress" | "submitted" | "reviewed";
        submittedAt: Date | null;
        reviewedAt: Date | null;
        coachReviewNote: string | null;
        athlete: {
          id: string;
          displayName: string;
        };
      }>;
      targetGroups: Array<{
        groupId: string;
      }>;
      targetMembers: Array<{
        clubMembership: {
          user: {
            displayName: string;
          };
        };
      }>;
    },
    groups: Array<{ id: string; name: string; parentGroupId: string | null }>
  ): CoachAssignmentPlan {
    const completedAthleteNames = assignment.submissions
      .filter((submission) => submission.status === "submitted" || submission.status === "reviewed")
      .map((submission) => submission.athlete.displayName);
    const targetLabels = assignment.assignAllMembers
      ? ["Entire Team"]
      : [
          ...assignment.targetGroups
            .map((target) => getGroupLabel(target.groupId, groups))
            .filter((label): label is string => Boolean(label)),
          ...assignment.targetMembers.map((target) => target.clubMembership.user.displayName)
        ];
    const submissionSummaries: CoachAssignmentSubmissionSummary[] = assignment.submissions.map((submission) => ({
      athleteId: submission.athleteId,
      athleteName: submission.athlete.displayName,
      status: submission.status,
      submittedAt: submission.submittedAt?.toISOString(),
      reviewedAt: submission.reviewedAt?.toISOString(),
      coachReviewNote: submission.coachReviewNote ?? undefined
    }));

    return {
      id: assignment.id,
      title: assignment.title,
      description: assignment.description,
      dueAt: assignment.dueAt.toISOString(),
      type: assignment.type,
      kind: assignment.kind,
      targetLabels,
      recipientCount: assignment.submissions.length,
      completedAthleteNames,
      submissionSummaries,
      externalUrl: assignment.externalUrl ?? undefined
    };
  }
}
