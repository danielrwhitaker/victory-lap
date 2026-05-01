import type { ExpoConfig } from "expo/config";

const defaultEasProjectId = "d3883f07-a112-4194-8fb0-1cfcaef617cb";
const easProjectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? defaultEasProjectId;
const easProjectSlug = "victory-lap-dev";
const appVariant =
  process.env.APP_VARIANT ??
  (process.env.EAS_BUILD_PROFILE === "production"
    ? "production"
    : process.env.EAS_BUILD_PROFILE === "showcase"
      ? "showcase"
    : process.env.EAS_BUILD_PROFILE === "sample"
      ? "sample"
    : process.env.EAS_BUILD_PROFILE === "preview"
      ? "preview"
      : "development");

const variantConfig = {
  development: {
    name: "Victory Lap Dev",
    slug: easProjectSlug,
    scheme: "victorylap-dev",
    bundleIdentifier: "com.drobe.victorylap.dev",
    packageName: "com.drobe.victorylap.dev"
  },
  preview: {
    name: "Victory Lap Preview",
    slug: easProjectSlug,
    scheme: "victorylap-preview",
    bundleIdentifier: "com.drobe.victorylap.preview",
    packageName: "com.drobe.victorylap.preview"
  },
  showcase: {
    name: "Victory Lap Showcase",
    slug: easProjectSlug,
    scheme: "victorylap-showcase",
    bundleIdentifier: "com.drobe.victorylap.showcase",
    packageName: "com.drobe.victorylap.showcase"
  },
  sample: {
    name: "Victory Lap Sample",
    slug: easProjectSlug,
    scheme: "victorylap-sample",
    bundleIdentifier: "com.drobe.victorylap.sample",
    packageName: "com.drobe.victorylap.sample"
  },
  production: {
    name: "Victory Lap",
    slug: easProjectSlug,
    scheme: "victorylap",
    bundleIdentifier: "com.drobe.victorylap",
    packageName: "com.drobe.victorylap"
  }
} as const;

const selectedVariant =
  variantConfig[appVariant as keyof typeof variantConfig] ?? variantConfig.development;
const usesDevClientPlugin = appVariant === "development" || appVariant === "preview" || appVariant === "sample";

const config: ExpoConfig = {
  name: selectedVariant.name,
  slug: selectedVariant.slug,
  scheme: selectedVariant.scheme,
  version: "0.1.0",
  runtimeVersion: {
    policy: "appVersion"
  },
  userInterfaceStyle: "dark",
  orientation: "portrait",
  platforms: ["ios", "android"],
  assetBundlePatterns: ["**/*"],
  plugins: [usesDevClientPlugin ? "expo-dev-client" : null, "expo-notifications"].filter(
    (plugin): plugin is string => Boolean(plugin)
  ),
  ios: {
    bundleIdentifier: selectedVariant.bundleIdentifier,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false
    }
  },
  android: {
    package: selectedVariant.packageName
  },
  extra: {
    appVariant,
    eas: easProjectId
      ? {
          projectId: easProjectId
        }
      : undefined
  },
  updates: easProjectId
    ? {
        url: `https://u.expo.dev/${easProjectId}`
      }
    : undefined
};

export default config;
