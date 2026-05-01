import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type ActivityDetailCardProps = {
  title: string;
  providerLabel?: string;
  startedAtLabel?: string;
  sportType?: "run" | "trail_run" | "walk";
  summary?: string;
  imageUri?: string;
  body?: string;
  tags?: string[];
  metrics: Array<{
    label: string;
    value: string;
    detail?: string;
  }>;
};

function getActivityIconName(sportType?: ActivityDetailCardProps["sportType"]): React.ComponentProps<typeof Ionicons>["name"] {
  if (sportType === "trail_run") {
    return "map-outline";
  }
  if (sportType === "walk") {
    return "walk-outline";
  }
  return "footsteps-outline";
}

function getActivityLabel(sportType?: ActivityDetailCardProps["sportType"]): string {
  if (sportType === "trail_run") {
    return "Trail Run";
  }
  if (sportType === "walk") {
    return "Walk";
  }
  return "Run";
}

export function ActivityDetailCard({
  title,
  providerLabel,
  startedAtLabel,
  sportType,
  summary,
  imageUri,
  body,
  tags,
  metrics
}: ActivityDetailCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.hero}>
        <View style={styles.heroHeader}>
          <Ionicons color="#FC4C02" name={getActivityIconName(sportType)} size={20} />
          <Text style={styles.heroEyebrow}>{getActivityLabel(sportType)}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.meta}>{[providerLabel, startedAtLabel].filter(Boolean).join(" | ")}</Text>
        {summary ? <Text style={styles.summary}>{summary}</Text> : null}
      </View>
      {imageUri ? <Image source={{ uri: imageUri }} style={styles.image} /> : null}
      <View style={styles.metricGrid}>
        {metrics.map((metric) => (
          <View key={metric.label} style={styles.metricCard}>
            <Text style={styles.metricLabel}>{metric.label}</Text>
            <Text style={styles.metricValue}>{metric.value}</Text>
            {metric.detail ? <Text style={styles.metricDetail}>{metric.detail}</Text> : null}
          </View>
        ))}
      </View>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {tags?.length ? <Text style={styles.tags}>{tags.map((tag) => `#${tag}`).join(" ")}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    padding: 16
  },
  hero: {
    gap: 6
  },
  heroHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  heroEyebrow: {
    color: "#FC4C02",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28
  },
  meta: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18
  },
  summary: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 20
  },
  image: {
    borderRadius: 16,
    height: 220,
    width: "100%"
  },
  metricGrid: {
    gap: 10
  },
  metricCard: {
    backgroundColor: "#0F172A",
    borderColor: "#1E293B",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 12
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  metricValue: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  metricDetail: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  body: {
    color: "#E2E8F0",
    fontSize: 14,
    lineHeight: 21
  },
  tags: {
    color: "#7DD3FC",
    fontSize: 12
  }
});
