import test from "node:test";
import assert from "node:assert/strict";
import { EventRsvpService } from "./event-rsvp-service.js";
import { prisma } from "../db/client.js";

test("listAttendeesForEvent includes persisted attendance status metadata", async () => {
  const service = new EventRsvpService();
  const originalEventRsvpFindMany = prisma.eventRsvp.findMany;
  const originalEventAttendanceStatusFindMany = prisma.eventAttendanceStatus.findMany;

  (prisma.eventRsvp as any).findMany = async () => [
    {
      userId: "athlete-1",
      rsvpedAt: new Date("2026-04-20T18:00:00.000Z"),
      user: {
        displayName: "Avery Runner",
        homeCity: "Boulder"
      }
    }
  ];
  (prisma.eventAttendanceStatus as any).findMany = async () => [
    {
      userId: "athlete-1",
      status: "confirmed",
      markedAt: new Date("2026-04-20T19:00:00.000Z"),
      markedByUser: {
        displayName: "Coach Example"
      }
    }
  ];

  try {
    const attendees = await service.listAttendeesForEvent("event-1");

    assert.deepEqual(attendees, [
      {
        userId: "athlete-1",
        displayName: "Avery Runner",
        homeCity: "Boulder",
        rsvpedAt: "2026-04-20T18:00:00.000Z",
        attendanceStatus: "confirmed",
        attendanceMarkedAt: "2026-04-20T19:00:00.000Z",
        attendanceMarkedByLabel: "Coach Example"
      }
    ]);
  } finally {
    (prisma.eventRsvp as any).findMany = originalEventRsvpFindMany;
    (prisma.eventAttendanceStatus as any).findMany = originalEventAttendanceStatusFindMany;
  }
});

test("listAttendanceForEvent returns roster-wide attendance with RSVP context", async () => {
  const service = new EventRsvpService();
  const originalEventFindUnique = prisma.event.findUnique;
  const originalMembershipFindUnique = prisma.clubMembership.findUnique;
  const originalMembershipFindMany = prisma.clubMembership.findMany;
  const originalEventRsvpFindMany = prisma.eventRsvp.findMany;
  const originalAttendanceFindMany = prisma.eventAttendanceStatus.findMany;

  (prisma.event as any).findUnique = async () => ({
    clubId: "club-1"
  });
  (prisma.clubMembership as any).findUnique = async ({ where }: any) => ({
    clubId: where.clubId_userId.clubId,
    userId: where.clubId_userId.userId,
    role: "owner"
  });
  (prisma.clubMembership as any).findMany = async () => [
    {
      userId: "athlete-1",
      user: {
        displayName: "Avery Runner",
        homeCity: "Boulder"
      }
    },
    {
      userId: "athlete-2",
      user: {
        displayName: "Jordan Hill",
        homeCity: "Fort Collins"
      }
    }
  ];
  (prisma.eventRsvp as any).findMany = async () => [{ userId: "athlete-1" }];
  (prisma.eventAttendanceStatus as any).findMany = async () => [
    {
      userId: "athlete-2",
      status: "excused",
      markedAt: new Date("2026-04-20T20:00:00.000Z"),
      markedByUser: {
        displayName: "Coach Example"
      }
    }
  ];

  try {
    const attendance = await service.listAttendanceForEvent("coach-1", "event-1");

    assert.deepEqual(attendance, [
      {
        userId: "athlete-1",
        displayName: "Avery Runner",
        homeCity: "Boulder",
        hasRsvp: true,
        status: undefined,
        markedAt: undefined,
        markedByLabel: undefined
      },
      {
        userId: "athlete-2",
        displayName: "Jordan Hill",
        homeCity: "Fort Collins",
        hasRsvp: false,
        status: "excused",
        markedAt: "2026-04-20T20:00:00.000Z",
        markedByLabel: "Coach Example"
      }
    ]);
  } finally {
    (prisma.event as any).findUnique = originalEventFindUnique;
    (prisma.clubMembership as any).findUnique = originalMembershipFindUnique;
    (prisma.clubMembership as any).findMany = originalMembershipFindMany;
    (prisma.eventRsvp as any).findMany = originalEventRsvpFindMany;
    (prisma.eventAttendanceStatus as any).findMany = originalAttendanceFindMany;
  }
});

test("setAttendanceStatus upserts persisted attendance and returns the updated summary", async () => {
  const service = new EventRsvpService();
  const originalEventFindUnique = prisma.event.findUnique;
  const originalMembershipFindUnique = prisma.clubMembership.findUnique;
  const originalEventRsvpFindUnique = prisma.eventRsvp.findUnique;
  const originalAttendanceUpsert = prisma.eventAttendanceStatus.upsert;

  (prisma.event as any).findUnique = async () => ({
    clubId: "club-1"
  });
  (prisma.clubMembership as any).findUnique = async ({ where }: any) => {
    if (where.clubId_userId?.userId === "coach-1") {
      return {
        clubId: "club-1",
        userId: "coach-1",
        role: "owner"
      };
    }

    return {
      clubId: "club-1",
      userId: "athlete-1",
      role: "member",
      user: {
        displayName: "Avery Runner",
        homeCity: "Boulder"
      }
    };
  };
  (prisma.eventRsvp as any).findUnique = async () => ({
    userId: "athlete-1"
  });
  (prisma.eventAttendanceStatus as any).upsert = async ({ create, update }: any) => ({
    eventId: create.eventId,
    userId: create.userId,
    status: update.status,
    markedAt: new Date("2026-04-20T21:00:00.000Z"),
    markedByUser: {
      displayName: "Coach Example"
    }
  });

  try {
    const attendance = await service.setAttendanceStatus("coach-1", "event-1", "athlete-1", "absent");

    assert.deepEqual(attendance, {
      userId: "athlete-1",
      displayName: "Avery Runner",
      homeCity: "Boulder",
      hasRsvp: true,
      status: "absent",
      markedAt: "2026-04-20T21:00:00.000Z",
      markedByLabel: "Coach Example"
    });
  } finally {
    (prisma.event as any).findUnique = originalEventFindUnique;
    (prisma.clubMembership as any).findUnique = originalMembershipFindUnique;
    (prisma.eventRsvp as any).findUnique = originalEventRsvpFindUnique;
    (prisma.eventAttendanceStatus as any).upsert = originalAttendanceUpsert;
  }
});

test("setAttendanceStatus clears persisted attendance when cycled back to unmarked", async () => {
  const service = new EventRsvpService();
  const originalEventFindUnique = prisma.event.findUnique;
  const originalMembershipFindUnique = prisma.clubMembership.findUnique;
  const originalEventRsvpFindUnique = prisma.eventRsvp.findUnique;
  const originalAttendanceDeleteMany = prisma.eventAttendanceStatus.deleteMany;

  (prisma.event as any).findUnique = async () => ({
    clubId: "club-1"
  });
  (prisma.clubMembership as any).findUnique = async ({ where }: any) => {
    if (where.clubId_userId?.userId === "coach-1") {
      return {
        clubId: "club-1",
        userId: "coach-1",
        role: "owner"
      };
    }

    return {
      clubId: "club-1",
      userId: "athlete-1",
      role: "member",
      user: {
        displayName: "Avery Runner",
        homeCity: "Boulder"
      }
    };
  };
  (prisma.eventRsvp as any).findUnique = async () => null;
  (prisma.eventAttendanceStatus as any).deleteMany = async () => ({ count: 1 });

  try {
    const attendance = await service.setAttendanceStatus("coach-1", "event-1", "athlete-1", null);

    assert.deepEqual(attendance, {
      userId: "athlete-1",
      displayName: "Avery Runner",
      homeCity: "Boulder",
      hasRsvp: false,
      status: undefined,
      markedAt: undefined,
      markedByLabel: undefined
    });
  } finally {
    (prisma.event as any).findUnique = originalEventFindUnique;
    (prisma.clubMembership as any).findUnique = originalMembershipFindUnique;
    (prisma.eventRsvp as any).findUnique = originalEventRsvpFindUnique;
    (prisma.eventAttendanceStatus as any).deleteMany = originalAttendanceDeleteMany;
  }
});
