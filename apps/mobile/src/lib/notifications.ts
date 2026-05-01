import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { mobileConfig } from "../config";

export type NotificationRegistration =
  | { mode: "dev_build_push"; expoPushToken: string; platform: string }
  | { mode: "expo_go_local"; platform: string }
  | { mode: "unsupported"; platform: string; reason: string };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

function isExpoGo(): boolean {
  return Constants.appOwnership === "expo";
}

export async function registerForNotificationsAsync(): Promise<NotificationRegistration> {
  const platform = Platform.OS;

  if (!Device.isDevice) {
    return {
      mode: "unsupported",
      platform,
      reason: "Push notifications require a physical device."
    };
  }

  const permissions = await Notifications.getPermissionsAsync();
  let finalStatus = permissions.status;

  if (finalStatus !== "granted") {
    const requestedPermissions = await Notifications.requestPermissionsAsync();
    finalStatus = requestedPermissions.status;
  }

  if (finalStatus !== "granted") {
    return {
      mode: "unsupported",
      platform,
      reason: "Notification permission was not granted."
    };
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX
    });
  }

  if (isExpoGo()) {
    return {
      mode: "expo_go_local",
      platform
    };
  }

  const projectId =
    mobileConfig.easProjectId ||
    Constants.easConfig?.projectId ||
    Constants.expoConfig?.extra?.eas?.projectId;

  if (!projectId) {
    return {
      mode: "unsupported",
      platform,
      reason: "Missing EAS project ID for Expo push registration."
    };
  }

  const token = await Notifications.getExpoPushTokenAsync({
    projectId
  });

  return {
    mode: "dev_build_push",
    expoPushToken: token.data,
    platform
  };
}

export async function scheduleLocalNotificationAsync(input: {
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: input.title,
      body: input.body,
      data: input.data
    },
    trigger: null
  });
}

export { Notifications };
