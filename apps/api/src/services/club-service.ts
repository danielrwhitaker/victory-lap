import type { Club, ClubDiscoveryQuery, Event } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { toDomainClub, toDomainEvent } from "../db/mappers.js";

export class ClubService {
  async listClubs(query?: ClubDiscoveryQuery): Promise<Club[]> {
    const clubs = await prisma.club.findMany({
      where: {
        city: query?.city
          ? {
              contains: query.city,
              mode: "insensitive"
            }
          : undefined,
        OR: query?.search
          ? [
              {
                name: {
                  contains: query.search,
                  mode: "insensitive"
                }
              },
              {
                description: {
                  contains: query.search,
                  mode: "insensitive"
                }
              }
            ]
          : undefined,
        skillBand: query?.skillBand,
        weeklyMileageMin: query?.weeklyMileage ? { lte: query.weeklyMileage } : undefined,
        weeklyMileageMax: query?.weeklyMileage ? { gte: query.weeklyMileage } : undefined
      },
      include: {
        memberships: true
      },
      orderBy: {
        name: "asc"
      }
    });

    const mappedClubs = clubs.map(toDomainClub);

    if (query?.sort === "name") {
      return mappedClubs.sort((left, right) => left.name.localeCompare(right.name));
    }

    return mappedClubs.sort((left, right) => {
      const rightScore = this.getDiscoveryScore(right, query);
      const leftScore = this.getDiscoveryScore(left, query);

      if (rightScore !== leftScore) {
        return rightScore - leftScore;
      }

      return left.name.localeCompare(right.name);
    });
  }

  async listEventsForClub(clubId: string): Promise<Event[]> {
    const events = await prisma.event.findMany({
      where: {
        clubId
      },
      include: {
        rsvps: true
      },
      orderBy: {
        scheduledAt: "asc"
      }
    });

    return events.map(toDomainEvent);
  }

  async listClubsForUser(userId: string): Promise<Club[]> {
    const memberships = await prisma.clubMembership.findMany({
      where: { userId },
      include: {
        club: {
          include: {
            memberships: true
          }
        }
      },
      orderBy: {
        joinedAt: "asc"
      }
    });

    return memberships.map((membership) => toDomainClub(membership.club));
  }

  async createClub(
    ownerId: string,
    input: {
      name: string;
      description: string;
      city: string;
      latitude: number;
      longitude: number;
      skillBand: "beginner" | "intermediate" | "advanced";
      paceMin: number;
      paceMax: number;
      weeklyMileageMin: number;
      weeklyMileageMax: number;
      visibility: "public" | "private";
    }
  ): Promise<Club> {
    const club = await prisma.club.create({
      data: {
        id: `club_${crypto.randomUUID()}`,
        ownerId,
        name: input.name,
        description: input.description,
        city: input.city,
        latitude: input.latitude,
        longitude: input.longitude,
        skillBand: input.skillBand,
        paceMin: input.paceMin,
        paceMax: input.paceMax,
        weeklyMileageMin: input.weeklyMileageMin,
        weeklyMileageMax: input.weeklyMileageMax,
        visibility: input.visibility,
        memberships: {
          create: {
            userId: ownerId,
            role: "owner"
          }
        }
      },
      include: {
        memberships: true
      }
    });

    return toDomainClub(club);
  }

  async updateClub(
    userId: string,
    clubId: string,
    input: {
      name: string;
      description: string;
      city: string;
      latitude: number;
      longitude: number;
      skillBand: "beginner" | "intermediate" | "advanced";
      paceMin: number;
      paceMax: number;
      weeklyMileageMin: number;
      weeklyMileageMax: number;
      visibility: "public" | "private";
    }
  ): Promise<Club> {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      include: { memberships: true }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId !== userId) {
      throw new Error("Only the club owner can update the club.");
    }

    const updatedClub = await prisma.club.update({
      where: { id: clubId },
      data: {
        name: input.name,
        description: input.description,
        city: input.city,
        latitude: input.latitude,
        longitude: input.longitude,
        skillBand: input.skillBand,
        paceMin: input.paceMin,
        paceMax: input.paceMax,
        weeklyMileageMin: input.weeklyMileageMin,
        weeklyMileageMax: input.weeklyMileageMax,
        visibility: input.visibility
      },
      include: {
        memberships: true
      }
    });

    return toDomainClub(updatedClub);
  }

  async joinClub(userId: string, clubId: string): Promise<void> {
    await prisma.clubMembership.upsert({
      where: {
        clubId_userId: {
          clubId,
          userId
        }
      },
      update: {},
      create: {
        clubId,
        userId,
        role: "member"
      }
    });
  }

  async leaveClub(userId: string, clubId: string): Promise<void> {
    const club = await prisma.club.findUnique({
      where: { id: clubId }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId === userId) {
      throw new Error("The club owner cannot leave the club without transferring ownership.");
    }

    await prisma.clubMembership.deleteMany({
      where: {
        clubId,
        userId
      }
    });
  }

  async transferOwnership(currentOwnerId: string, clubId: string, nextOwnerId: string): Promise<Club> {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      include: {
        memberships: true
      }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId !== currentOwnerId) {
      throw new Error("Only the club owner can transfer ownership.");
    }

    const nextOwnerMembership = club.memberships.find((membership) => membership.userId === nextOwnerId);

    if (!nextOwnerMembership) {
      throw new Error("New owner must already be a club member.");
    }

    const updatedClub = await prisma.$transaction(async (tx) => {
      await tx.clubMembership.updateMany({
        where: {
          clubId,
          userId: currentOwnerId
        },
        data: {
          role: "member"
        }
      });

      await tx.clubMembership.updateMany({
        where: {
          clubId,
          userId: nextOwnerId
        },
        data: {
          role: "owner"
        }
      });

      return tx.club.update({
        where: { id: clubId },
        data: {
          ownerId: nextOwnerId
        },
        include: {
          memberships: true
        }
      });
    });

    return toDomainClub(updatedClub);
  }

  async removeMember(ownerId: string, clubId: string, memberUserId: string): Promise<void> {
    const club = await prisma.club.findUnique({
      where: { id: clubId }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId !== ownerId) {
      throw new Error("Only the club owner can remove members.");
    }

    if (memberUserId === ownerId) {
      throw new Error("Owner cannot remove themselves. Transfer ownership first.");
    }

    await prisma.clubMembership.deleteMany({
      where: {
        clubId,
        userId: memberUserId
      }
    });
  }

  async deleteClub(ownerId: string, clubId: string): Promise<void> {
    const club = await prisma.club.findUnique({
      where: { id: clubId }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId !== ownerId) {
      throw new Error("Only the club owner can delete the club.");
    }

    await prisma.club.delete({
      where: { id: clubId }
    });
  }

  async createEvent(
    userId: string,
    clubId: string,
    input: {
      title: string;
      scheduledAt: string;
      distanceKm: number;
      surface: "road" | "trail" | "track";
      capacity: number;
    }
  ): Promise<Event> {
    const club = await prisma.club.findUnique({
      where: { id: clubId }
    });

    if (!club) {
      throw new Error("Club not found.");
    }

    if (club.ownerId !== userId) {
      throw new Error("Only the club owner can create events.");
    }

    const event = await prisma.event.create({
      data: {
        id: `event_${crypto.randomUUID()}`,
        clubId,
        title: input.title,
        scheduledAt: new Date(input.scheduledAt),
        distanceKm: input.distanceKm,
        surface: input.surface,
        capacity: input.capacity
      }
    });

    return toDomainEvent(event);
  }

  async deleteEvent(userId: string, eventId: string): Promise<void> {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: true
      }
    });

    if (!event) {
      throw new Error("Event not found.");
    }

    if (event.club.ownerId !== userId) {
      throw new Error("Only the club owner can delete events.");
    }

    await prisma.event.delete({
      where: { id: eventId }
    });
  }

  private getDiscoveryScore(club: Club, query?: ClubDiscoveryQuery): number {
    let score = 0;

    if (!query) {
      return score;
    }

    if (query.city && club.city.toLowerCase() === query.city.toLowerCase()) {
      score += 3;
    }

    if (query.skillBand && club.skillBand === query.skillBand) {
      score += 3;
    }

    if (
      typeof query.weeklyMileage === "number" &&
      query.weeklyMileage >= club.weeklyMileageBand[0] &&
      query.weeklyMileage <= club.weeklyMileageBand[1]
    ) {
      score += 2;
    }

    if (
      query.search &&
      (club.name.toLowerCase().includes(query.search.toLowerCase()) ||
        club.description.toLowerCase().includes(query.search.toLowerCase()))
    ) {
      score += 1;
    }

    return score;
  }
}
