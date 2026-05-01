import type { NormalizedActivity } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { toDomainActivity, toActivityCreateInput } from "../db/activity-mappers.js";

export class ActivityService {
  async listActivitiesForUser(userId: string): Promise<NormalizedActivity[]> {
    const activities = await prisma.activity.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" }
    });

    return activities.map(toDomainActivity);
  }

  async upsertActivities(activities: NormalizedActivity[]): Promise<number> {
    let writes = 0;

    for (const activity of activities) {
      const data = toActivityCreateInput(activity);

      await prisma.activity.upsert({
        where: {
          provider_providerActivityId_userId: {
            provider: activity.provider,
            providerActivityId: activity.providerActivityId,
            userId: activity.userId
          }
        },
        update: data,
        create: data
      });

      writes += 1;
    }

    return writes;
  }
}
