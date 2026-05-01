import type { Prisma } from "@prisma/client";
import type { NormalizedActivity } from "@victorylap/domain";

type PrismaActivity = Prisma.ActivityGetPayload<Record<string, never>>;

export function toDomainActivity(activity: PrismaActivity): NormalizedActivity {
  return {
    id: activity.id,
    provider: activity.provider,
    providerActivityId: activity.providerActivityId,
    userId: activity.userId,
    title: activity.title,
    startedAt: activity.startedAt.toISOString(),
    distanceMeters: activity.distanceMeters,
    movingTimeSeconds: activity.movingTimeSeconds,
    elapsedTimeSeconds: activity.elapsedTimeSeconds,
    elevationGainMeters: activity.elevationGainMeters,
    averageHeartRate: activity.averageHeartRate ?? undefined,
    averagePaceSecondsPerKm: activity.averagePaceSecondsPerKm,
    sportType: activity.sportType,
    visibility: activity.visibility,
    sourcePayload: activity.sourcePayloadJson as Record<string, unknown>
  };
}

export function toActivityCreateInput(activity: NormalizedActivity): Prisma.ActivityUncheckedCreateInput {
  return {
    userId: activity.userId,
    provider: activity.provider,
    providerActivityId: activity.providerActivityId,
    title: activity.title,
    startedAt: new Date(activity.startedAt),
    distanceMeters: activity.distanceMeters,
    movingTimeSeconds: activity.movingTimeSeconds,
    elapsedTimeSeconds: activity.elapsedTimeSeconds,
    elevationGainMeters: activity.elevationGainMeters,
    averageHeartRate: activity.averageHeartRate,
    averagePaceSecondsPerKm: activity.averagePaceSecondsPerKm,
    sportType: activity.sportType,
    visibility: activity.visibility,
    sourcePayloadJson: activity.sourcePayload as Prisma.InputJsonValue
  };
}
