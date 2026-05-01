import type { ClubMemberSummary, ClubMembership } from "@victorylap/domain";
import { prisma } from "../db/client.js";

export class ClubMembershipService {
  async listMembershipsForUser(userId: string): Promise<ClubMembership[]> {
    const memberships = await prisma.clubMembership.findMany({
      where: { userId },
      orderBy: { joinedAt: "asc" }
    });

    return memberships.map((membership) => ({
      id: membership.id,
      clubId: membership.clubId,
      userId: membership.userId,
      role: membership.role,
      joinedAt: membership.joinedAt.toISOString()
    }));
  }

  async listMembersForClub(clubId: string): Promise<ClubMemberSummary[]> {
    const memberships = await prisma.clubMembership.findMany({
      where: { clubId },
      include: {
        user: true
      },
      orderBy: {
        joinedAt: "asc"
      }
    });

    return memberships.map((membership) => ({
      userId: membership.userId,
      displayName: membership.user.displayName,
      homeCity: membership.user.homeCity,
      role: membership.role,
      joinedAt: membership.joinedAt.toISOString()
    }));
  }
}
