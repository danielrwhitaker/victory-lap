import type { AdminUserSummary, ExperienceLevel, UserDirectoryEntry, UserProfile } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { toDomainUser } from "../db/user-mappers.js";

type CreateUserInput = {
  id?: string;
  email: string;
  displayName: string;
  homeCity: string;
  isAdmin?: boolean;
  shareOnlineStatus?: boolean;
  weeklyMileageTarget?: number;
  preferredPaceMinPerMile?: [number, number];
  experienceLevel?: ExperienceLevel;
  preferredDistancesKm?: number[];
};

function makeUserId(email: string): string {
  return email
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export class UserService {
  async listAdminUsers(search?: string): Promise<AdminUserSummary[]> {
    const users = await prisma.user.findMany({
      where: search?.trim()
        ? {
            OR: [
              {
                displayName: {
                  contains: search.trim(),
                  mode: "insensitive"
                }
              },
              {
                email: {
                  contains: search.trim(),
                  mode: "insensitive"
                }
              },
              {
                homeCity: {
                  contains: search.trim(),
                  mode: "insensitive"
                }
              }
            ]
          }
        : undefined,
      orderBy: [{ isAdmin: "desc" }, { displayName: "asc" }],
      take: 50
    });

    return users.map((user) => ({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      homeCity: user.homeCity,
      experienceLevel: user.experienceLevel,
      isAdmin: user.isAdmin
    }));
  }

  async searchUsers(search: string | undefined, excludeUserId?: string): Promise<UserDirectoryEntry[]> {
    const users = await prisma.user.findMany({
      where: {
        id: excludeUserId ? { not: excludeUserId } : undefined,
        OR: search?.trim()
          ? [
              {
                displayName: {
                  contains: search.trim(),
                  mode: "insensitive"
                }
              },
              {
                homeCity: {
                  contains: search.trim(),
                  mode: "insensitive"
                }
              }
            ]
          : undefined
      },
      orderBy: [{ displayName: "asc" }],
      take: 12
    });

    return users.map((user) => ({
      id: user.id,
      displayName: user.displayName,
      homeCity: user.homeCity,
      experienceLevel: user.experienceLevel
    }));
  }

  async listUsers(): Promise<UserProfile[]> {
    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: "asc"
      }
    });

    return users.map(toDomainUser);
  }

  async createUser(input: CreateUserInput): Promise<UserProfile> {
    const createdUser = await prisma.user.create({
      data: {
        id: input.id ?? makeUserId(input.email),
        email: input.email,
        displayName: input.displayName,
        homeCity: input.homeCity,
        isAdmin: input.isAdmin ?? false,
        shareOnlineStatus: input.shareOnlineStatus ?? false,
        weeklyMileageTarget: input.weeklyMileageTarget ?? 20,
        preferredPaceMin: input.preferredPaceMinPerMile?.[0] ?? 8,
        preferredPaceMax: input.preferredPaceMinPerMile?.[1] ?? 10,
        experienceLevel: input.experienceLevel ?? "beginner",
        preferredDistancesKm: input.preferredDistancesKm ?? [5, 10]
      }
    });

    return toDomainUser(createdUser);
  }

  async getUserById(userId: string): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    return user ? toDomainUser(user) : null;
  }

  async ensureUserProfile(input: {
    id: string;
    email: string;
    displayName?: string | null;
  }): Promise<UserProfile> {
    const user = await prisma.user.upsert({
      where: { id: input.id },
      update: {
        email: input.email,
        displayName: input.displayName?.trim() || input.email.split("@")[0]
      },
      create: {
        id: input.id,
        email: input.email,
        displayName: input.displayName?.trim() || input.email.split("@")[0],
        homeCity: "Set your city",
        isAdmin: false,
        shareOnlineStatus: false,
        weeklyMileageTarget: 20,
        preferredPaceMin: 8,
        preferredPaceMax: 10,
        experienceLevel: "beginner",
        preferredDistancesKm: [5, 10]
      }
    });

    return toDomainUser(user);
  }

  async updateUserProfile(userId: string, input: {
    displayName: string;
    homeCity: string;
    shareOnlineStatus?: boolean;
    weeklyMileageTarget?: number;
  }): Promise<UserProfile> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        displayName: input.displayName,
        homeCity: input.homeCity,
        shareOnlineStatus: input.shareOnlineStatus,
        weeklyMileageTarget: input.weeklyMileageTarget
      }
    });

    return toDomainUser(user);
  }

  async setAdminStatus(userId: string, isAdmin: boolean): Promise<AdminUserSummary> {
    const existingUser = await prisma.user.findUnique({
      where: {
        id: userId
      },
      select: {
        id: true,
        isAdmin: true
      }
    });

    if (!existingUser) {
      throw new Error("User not found.");
    }

    if (existingUser.isAdmin && !isAdmin) {
      const adminCount = await prisma.user.count({
        where: {
          isAdmin: true
        }
      });

      if (adminCount <= 1) {
        throw new Error("Victory Lap must keep at least one admin account.");
      }
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: userId
      },
      data: {
        isAdmin
      }
    });

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      displayName: updatedUser.displayName,
      homeCity: updatedUser.homeCity,
      experienceLevel: updatedUser.experienceLevel,
      isAdmin: updatedUser.isAdmin
    };
  }
}
