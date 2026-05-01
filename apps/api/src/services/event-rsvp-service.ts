import type { EventAttendanceStatusSummary, EventAttendeeSummary } from "@victorylap/domain";
import { prisma } from "../db/client.js";

export class EventRsvpService {
  async listRsvpedEventIdsForUser(userId: string): Promise<string[]> {
    const rsvps = await prisma.eventRsvp.findMany({
      where: { userId },
      select: { eventId: true }
    });

    return rsvps.map((rsvp) => rsvp.eventId);
  }

  async listAttendeesForEvent(eventId: string): Promise<EventAttendeeSummary[]> {
    const [attendees, statuses] = await Promise.all([
      prisma.eventRsvp.findMany({
        where: { eventId },
        include: { user: true },
        orderBy: { rsvpedAt: "asc" }
      }),
      prisma.eventAttendanceStatus.findMany({
        where: { eventId },
        select: {
          userId: true,
          status: true,
          markedAt: true,
          markedByUser: {
            select: {
              displayName: true
            }
          }
        }
      })
    ]);

    const statusByUserId = new Map(
      statuses.map((status) => [
        status.userId,
        {
          status: status.status,
          markedAt: status.markedAt.toISOString(),
          markedByLabel: status.markedByUser?.displayName
        }
      ])
    );

    return attendees.map((attendee) => ({
      userId: attendee.userId,
      displayName: attendee.user.displayName,
      homeCity: attendee.user.homeCity,
      rsvpedAt: attendee.rsvpedAt.toISOString(),
      attendanceStatus: statusByUserId.get(attendee.userId)?.status,
      attendanceMarkedAt: statusByUserId.get(attendee.userId)?.markedAt,
      attendanceMarkedByLabel: statusByUserId.get(attendee.userId)?.markedByLabel
    }));
  }

  async listAttendanceForEvent(requestingUserId: string, eventId: string): Promise<EventAttendanceStatusSummary[]> {
    const clubId = await this.assertCoachAccessForEvent(requestingUserId, eventId);
    const [memberships, rsvps, statuses] = await Promise.all([
      prisma.clubMembership.findMany({
        where: { clubId },
        include: {
          user: {
            select: {
              displayName: true,
              homeCity: true
            }
          }
        },
        orderBy: {
          user: {
            displayName: "asc"
          }
        }
      }),
      prisma.eventRsvp.findMany({
        where: { eventId },
        select: {
          userId: true
        }
      }),
      prisma.eventAttendanceStatus.findMany({
        where: { eventId },
        select: {
          userId: true,
          status: true,
          markedAt: true,
          markedByUser: {
            select: {
              displayName: true
            }
          }
        }
      })
    ]);

    const rsvpUserIds = new Set(rsvps.map((rsvp) => rsvp.userId));
    const statusByUserId = new Map(
      statuses.map((status) => [
        status.userId,
        {
          status: status.status,
          markedAt: status.markedAt.toISOString(),
          markedByLabel: status.markedByUser?.displayName
        }
      ])
    );

    return memberships.map((membership) => ({
      userId: membership.userId,
      displayName: membership.user.displayName,
      homeCity: membership.user.homeCity,
      hasRsvp: rsvpUserIds.has(membership.userId),
      status: statusByUserId.get(membership.userId)?.status,
      markedAt: statusByUserId.get(membership.userId)?.markedAt,
      markedByLabel: statusByUserId.get(membership.userId)?.markedByLabel
    }));
  }

  async setAttendanceStatus(
    requestingUserId: string,
    eventId: string,
    userId: string,
    status: EventAttendanceStatusSummary["status"] | null
  ): Promise<EventAttendanceStatusSummary> {
    const clubId = await this.assertCoachAccessForEvent(requestingUserId, eventId);
    const [membership, rsvp] = await Promise.all([
      prisma.clubMembership.findUnique({
        where: {
          clubId_userId: {
            clubId,
            userId
          }
        },
        include: {
          user: {
            select: {
              displayName: true,
              homeCity: true
            }
          }
        }
      }),
      prisma.eventRsvp.findUnique({
        where: {
          eventId_userId: {
            eventId,
            userId
          }
        },
        select: {
          userId: true
        }
      })
    ]);

    if (!membership) {
      throw new Error("Club member not found for this event.");
    }

    if (!status) {
      await prisma.eventAttendanceStatus.deleteMany({
        where: {
          eventId,
          userId
        }
      });

      return {
        userId: membership.userId,
        displayName: membership.user.displayName,
        homeCity: membership.user.homeCity,
        hasRsvp: Boolean(rsvp),
        status: undefined,
        markedAt: undefined,
        markedByLabel: undefined
      };
    }

    const attendance = await prisma.eventAttendanceStatus.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId
        }
      },
      update: {
        status,
        markedByUserId: requestingUserId,
        markedAt: new Date()
      },
      create: {
        eventId,
        userId,
        status,
        markedByUserId: requestingUserId
      },
      include: {
        markedByUser: {
          select: {
            displayName: true
          }
        }
      }
    });

    return {
      userId: membership.userId,
      displayName: membership.user.displayName,
      homeCity: membership.user.homeCity,
      hasRsvp: Boolean(rsvp),
      status: attendance.status,
      markedAt: attendance.markedAt.toISOString(),
      markedByLabel: attendance.markedByUser?.displayName
    };
  }

  async rsvpToEvent(userId: string, eventId: string): Promise<void> {
    await prisma.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId
        }
      },
      update: {},
      create: {
        eventId,
        userId
      }
    });
  }

  async cancelRsvp(userId: string, eventId: string): Promise<void> {
    await prisma.eventRsvp.deleteMany({
      where: {
        eventId,
        userId
      }
    });
  }

  private async assertCoachAccessForEvent(userId: string, eventId: string): Promise<string> {
    const event = await prisma.event.findUnique({
      where: {
        id: eventId
      },
      select: {
        clubId: true
      }
    });

    if (!event) {
      throw new Error("Event not found.");
    }

    const membership = await prisma.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId: event.clubId,
          userId
        }
      }
    });

    if (!membership) {
      throw new Error("You must belong to this team to manage event attendance.");
    }

    if (membership.role === "owner") {
      return event.clubId;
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
      throw new Error("Only verified coaches or team owners can manage event attendance.");
    }

    return event.clubId;
  }
}
