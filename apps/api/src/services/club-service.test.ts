import test from "node:test";
import assert from "node:assert/strict";
import { ClubService } from "./club-service.js";
import { prisma } from "../db/client.js";

test("joinClub upserts membership per club so one athlete can belong to multiple clubs", async () => {
  const service = new ClubService();
  const originalUpsert = prisma.clubMembership.upsert;
  const upsertCalls: any[] = [];

  (prisma.clubMembership as any).upsert = async (args: any) => {
    upsertCalls.push(args);
    return {};
  };

  try {
    await service.joinClub("athlete-1", "college-team");
    await service.joinClub("athlete-1", "org-club");

    assert.equal(upsertCalls.length, 2);
    assert.deepEqual(
      upsertCalls.map((call) => call.where.clubId_userId),
      [
        { clubId: "college-team", userId: "athlete-1" },
        { clubId: "org-club", userId: "athlete-1" }
      ]
    );
    assert.deepEqual(
      upsertCalls.map((call) => call.create),
      [
        { clubId: "college-team", userId: "athlete-1", role: "member" },
        { clubId: "org-club", userId: "athlete-1", role: "member" }
      ]
    );
  } finally {
    (prisma.clubMembership as any).upsert = originalUpsert;
  }
});

test("listClubsForUser returns all club memberships for the same athlete", async () => {
  const service = new ClubService();
  const originalFindMany = prisma.clubMembership.findMany;

  (prisma.clubMembership as any).findMany = async () => [
    {
      id: "membership-college",
      clubId: "college-team",
      userId: "athlete-1",
      role: "member",
      joinedAt: new Date("2026-04-01T00:00:00.000Z"),
      club: {
        id: "college-team",
        ownerId: "coach-1",
        name: "Pepperdine University",
        description: "College program",
        city: "Malibu",
        latitude: 34.03,
        longitude: -118.71,
        skillBand: "advanced",
        paceMin: 5.0,
        paceMax: 7.0,
        weeklyMileageMin: 45,
        weeklyMileageMax: 85,
        visibility: "private",
        memberships: [{ id: "membership-college" }]
      }
    },
    {
      id: "membership-org",
      clubId: "org-club",
      userId: "athlete-1",
      role: "member",
      joinedAt: new Date("2026-04-05T00:00:00.000Z"),
      club: {
        id: "org-club",
        ownerId: "owner-2",
        name: "Malibu Run Collective",
        description: "Community organization club",
        city: "Malibu",
        latitude: 34.02,
        longitude: -118.70,
        skillBand: "advanced",
        paceMin: 5.5,
        paceMax: 8.0,
        weeklyMileageMin: 20,
        weeklyMileageMax: 70,
        visibility: "public",
        memberships: [{ id: "membership-org" }]
      }
    }
  ];

  try {
    const clubs = await service.listClubsForUser("athlete-1");

    assert.equal(clubs.length, 2);
    assert.deepEqual(
      clubs.map((club) => club.id),
      ["college-team", "org-club"]
    );
    assert.deepEqual(
      clubs.map((club) => club.name),
      ["Pepperdine University", "Malibu Run Collective"]
    );
  } finally {
    (prisma.clubMembership as any).findMany = originalFindMany;
  }
});
