import Constants from "expo-constants";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { mobileConfig } from "../../config";
import { supabase } from "../../lib/supabase";

type SettingsCardProps = {
  apiBaseUrl: string;
  activeUserId: string | null;
};

type SetupCheck = {
  id: string;
  label: string;
  status: "ready" | "action_required";
  detail: string;
};

export function SettingsCard({ apiBaseUrl, activeUserId }: SettingsCardProps): React.JSX.Element {
  const [apiChecks, setApiChecks] = useState<SetupCheck[]>([]);
  const [apiStatus, setApiStatus] = useState("Checking API readiness...");

  useEffect(() => {
    let isMounted = true;

    async function loadReadiness(): Promise<void> {
      try {
        const response = await fetch(`${apiBaseUrl}/setup/readiness`);
        if (!response.ok) {
          throw new Error("API readiness endpoint unavailable.");
        }

        const payload = (await response.json()) as { checks: SetupCheck[] };
        if (!isMounted) {
          return;
        }

        setApiChecks(payload.checks);
        setApiStatus("API readiness loaded.");
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setApiChecks([]);
        setApiStatus(error instanceof Error ? error.message : "Unable to load readiness.");
      }
    }

    void loadReadiness();

    return () => {
      isMounted = false;
    };
  }, [apiBaseUrl]);

  const mobileChecks: SetupCheck[] = [
    {
      id: "mobile_supabase",
      label: "Mobile Supabase",
      status: supabase ? "ready" : "action_required",
      detail: supabase
        ? "Expo Supabase client env is configured."
        : "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in apps/mobile/.env."
    },
    {
      id: "mobile_api",
      label: "Mobile API URL",
      status:
        mobileConfig.apiBaseUrl.includes("127.0.0.1") || mobileConfig.apiBaseUrl.includes("localhost")
          ? "action_required"
          : "ready",
      detail:
        mobileConfig.apiBaseUrl.includes("127.0.0.1") || mobileConfig.apiBaseUrl.includes("localhost")
          ? "Use your LAN IP in EXPO_PUBLIC_API_BASE_URL for physical-device testing."
          : `Mobile API URL is ${mobileConfig.apiBaseUrl}.`
    },
    {
      id: "eas_project",
      label: "EAS Project ID",
      status: mobileConfig.easProjectId ? "ready" : "action_required",
      detail: mobileConfig.easProjectId
        ? "EXPO_PUBLIC_EAS_PROJECT_ID is configured for development-build push."
        : "Set EXPO_PUBLIC_EAS_PROJECT_ID to enable remote push registration in development builds."
    },
    {
      id: "runtime_mode",
      label: "Runtime Mode",
      status: "ready",
      detail:
        Constants.appOwnership === "expo"
          ? "Running in Expo Go. Remote push is unavailable here, but local notification previews work."
          : "Running outside Expo Go. Development-build push registration can work when env is complete."
    }
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>App Settings</Text>
      <View style={styles.row}>
        <Text style={styles.label}>API Base URL</Text>
        <Text style={styles.value}>{apiBaseUrl}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Active User</Text>
        <Text style={styles.value}>{activeUserId ?? "None selected"}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mobile Readiness</Text>
        {mobileChecks.map((check) => (
          <View key={check.id} style={styles.checkRow}>
            <Text style={styles.checkLabel}>
              {check.label}: {check.status === "ready" ? "Ready" : "Action required"}
            </Text>
            <Text style={styles.checkDetail}>{check.detail}</Text>
          </View>
        ))}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>API Readiness</Text>
        <Text style={styles.sectionMeta}>{apiStatus}</Text>
        {apiChecks.length ? (
          apiChecks.map((check) => (
            <View key={check.id} style={styles.checkRow}>
              <Text style={styles.checkLabel}>
                {check.label}: {check.status === "ready" ? "Ready" : "Action required"}
              </Text>
              <Text style={styles.checkDetail}>{check.detail}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.checkDetail}>Start the API to load backend readiness checks.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  row: {
    gap: 4
  },
  label: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  value: {
    color: "#E2E8F0",
    fontSize: 14
  },
  section: {
    gap: 8
  },
  sectionTitle: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700"
  },
  sectionMeta: {
    color: "#94A3B8",
    fontSize: 12
  },
  checkRow: {
    gap: 2
  },
  checkLabel: {
    color: "#E2E8F0",
    fontSize: 13,
    fontWeight: "700"
  },
  checkDetail: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 18
  }
});
