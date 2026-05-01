import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "../home/action-button";

export type ProviderAccountStatus = {
  id: string;
  provider: string;
  providerAthleteId: string | null;
  syncStatus: string;
  expiresAt: string | null;
  lastSyncedAt: string | null;
};

type ProviderStatusCardProps = {
  account?: ProviderAccountStatus;
  onConnect?: () => void;
  onSync?: () => void;
  isSyncing?: boolean;
};

function formatDate(value: string | null): string {
  if (!value) {
    return "Not available";
  }

  return new Date(value).toLocaleString();
}

export function ProviderStatusCard({ account, onConnect, onSync, isSyncing = false }: ProviderStatusCardProps): React.JSX.Element {
  if (!account) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Strava Connection</Text>
        <Text style={styles.stateDisconnected}>Not connected</Text>
        <Text style={styles.detail}>Authorize Strava to import runs for the current user.</Text>
        {onConnect ? <ActionButton label="Connect Strava" onPress={onConnect} /> : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Strava Connection</Text>
      <Text style={styles.stateConnected}>Connected</Text>
      <Text style={styles.detail}>Athlete ID: {account.providerAthleteId ?? "Unknown"}</Text>
      <Text style={styles.detail}>Sync status: {account.syncStatus}</Text>
      <Text style={styles.detail}>Last synced: {formatDate(account.lastSyncedAt)}</Text>
      <Text style={styles.detail}>Token expires: {formatDate(account.expiresAt)}</Text>
      {onSync ? <ActionButton disabled={isSyncing} label={isSyncing ? "Syncing..." : "Sync Strava"} onPress={onSync} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 18,
    padding: 16,
    gap: 8
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  stateConnected: {
    color: "#34D399",
    fontSize: 15,
    fontWeight: "700"
  },
  stateDisconnected: {
    color: "#F97316",
    fontSize: 15,
    fontWeight: "700"
  },
  detail: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 20
  }
});
