import type { Prisma } from "@prisma/client";
import type { UserProfile } from "@victorylap/domain";

type PrismaUser = Prisma.UserGetPayload<Record<string, never>>;

export function toDomainUser(user: PrismaUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    homeCity: user.homeCity,
    isAdmin: user.isAdmin,
    shareOnlineStatus: user.shareOnlineStatus,
    weeklyMileageTarget: user.weeklyMileageTarget,
    preferredPaceMinPerMile: [user.preferredPaceMin, user.preferredPaceMax],
    experienceLevel: user.experienceLevel,
    preferredDistancesKm: user.preferredDistancesKm
  };
}
