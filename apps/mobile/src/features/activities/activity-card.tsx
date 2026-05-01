import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NormalizedActivity } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

type ActivityCardProps = {
  activity: NormalizedActivity;
  onOpen?: () => void;
};

function formatDistance(distanceMeters: number): string {
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

function formatStartedAt(startedAt: string): string {
  const date = new Date(startedAt);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = secondsPerKm % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}

export function ActivityCard({ activity, onOpen }: ActivityCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{activity.title}</Text>
      <Text style={styles.date}>{formatStartedAt(activity.startedAt)}</Text>
      <Text style={styles.meta}>
        {formatDistance(activity.distanceMeters)} | {formatPace(activity.averagePaceSecondsPerKm)}
      </Text>
      <Text style={styles.detail}>
        {activity.elevationGainMeters} m gain | {activity.averageHeartRate ?? "N/A"} avg HR
      </Text>
      {onOpen ? <ActionButton label="Open Activity" onPress={onOpen} tone="secondary" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700"
  },
  date: {
    color: "#94A3B8",
    fontSize: 13
  },
  meta: {
    color: "#FBBF24",
    fontSize: 14,
    fontWeight: "600"
  },
  detail: {
    color: "#CBD5E1",
    fontSize: 14
  }
});
