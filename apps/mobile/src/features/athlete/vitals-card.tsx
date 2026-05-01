import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { AthleteVitals } from "@victorylap/domain";
import { SectionCard } from "./section-card";

type VitalsCardProps = {
  vitals?: AthleteVitals;
};

type MetricProps = {
  label: string;
  value: string;
};

function Metric({ label, value }: MetricProps): React.JSX.Element {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

export function VitalsCard({ vitals }: VitalsCardProps): React.JSX.Element {
  return (
    <SectionCard
      title="Vitals"
      subtitle={vitals ? "Daily readiness and recovery snapshot." : "Save your first vitals entry to unlock readiness tracking."}
    >
      <View style={styles.metricsGrid}>
        <Metric label="Resting HR" value={vitals?.restingHeartRate ? `${vitals.restingHeartRate} bpm` : "--"} />
        <Metric label="Sleep" value={vitals?.sleepHours ? `${vitals.sleepHours.toFixed(1)} h` : "--"} />
        <Metric label="Hydration" value={vitals?.hydrationLiters ? `${vitals.hydrationLiters.toFixed(1)} L` : "--"} />
        <Metric label="Soreness" value={vitals ? `${vitals.sorenessLevel}/10` : "--"} />
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>Stress: {vitals?.stressLevel ?? "--"}</Text>
        <Text style={styles.footerText}>Injury: {vitals?.injuryStatus ?? "--"}</Text>
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  metric: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    gap: 4,
    minWidth: "47%",
    padding: 14
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase"
  },
  metricValue: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "800"
  },
  footer: {
    flexDirection: "row",
    gap: 16
  },
  footerText: {
    color: "#CBD5E1",
    fontSize: 13,
    textTransform: "capitalize"
  }
});
