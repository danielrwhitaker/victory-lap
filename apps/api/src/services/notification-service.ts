import { prisma } from "../db/client.js";

type RegisterPushDeviceInput = {
  expoPushToken: string;
  platform: string;
  appMode: string;
};

type PushNotificationInput = {
  title: string;
  body: string;
  data?: Record<string, string>;
};

type ExpoPushMessage = {
  to: string;
  sound: "default";
  title: string;
  body: string;
  data?: Record<string, string>;
};

export class NotificationService {
  async registerPushDevice(userId: string, input: RegisterPushDeviceInput): Promise<void> {
    await prisma.pushDevice.upsert({
      where: { expoPushToken: input.expoPushToken },
      update: {
        userId,
        platform: input.platform,
        appMode: input.appMode,
        enabled: true,
        lastSeenAt: new Date()
      },
      create: {
        userId,
        expoPushToken: input.expoPushToken,
        platform: input.platform,
        appMode: input.appMode,
        enabled: true,
        lastSeenAt: new Date()
      }
    });
  }

  async sendPushToUsers(userIds: string[], notification: PushNotificationInput): Promise<void> {
    const uniqueUserIds = [...new Set(userIds)];

    if (!uniqueUserIds.length) {
      return;
    }

    const devices = await prisma.pushDevice.findMany({
      where: {
        userId: {
          in: uniqueUserIds
        },
        enabled: true
      }
    });

    if (!devices.length) {
      return;
    }

    const messages: ExpoPushMessage[] = devices.map((device: { expoPushToken: string }) => ({
      to: device.expoPushToken,
      sound: "default",
      title: notification.title,
      body: notification.body,
      data: notification.data
    }));

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(messages)
    });

    if (!response.ok) {
      return;
    }

    const payload = (await response.json()) as {
      data?: Array<{
        status: "ok" | "error";
        details?: {
          error?: string;
        };
      }>;
    };

    if (!Array.isArray(payload.data)) {
      return;
    }

    const invalidTokens = payload.data.flatMap((ticket, index) => {
      if (ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered") {
        return devices[index]?.expoPushToken ? [devices[index].expoPushToken] : [];
      }

      return [];
    });

    if (invalidTokens.length) {
      await prisma.pushDevice.updateMany({
        where: {
          expoPushToken: {
            in: invalidTokens
          }
        },
        data: {
          enabled: false
        }
      });
    }
  }
}
