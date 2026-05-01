import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Club } from "@victorylap/domain";

type ClubCardProps = {
  club: Club;
};

export function ClubCard({ club }: ClubCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{club.name}</Text>
      <Text style={styles.meta}>
        {club.city} | {club.skillBand} | {club.visibility}
      </Text>
      <Text style={styles.description}>{club.description}</Text>
      <Text style={styles.metrics}>
        Pace {club.typicalPaceMinPerMile[0]}-{club.typicalPaceMinPerMile[1]} min/mi | Mileage{" "}
        {club.weeklyMileageBand[0]}-{club.weeklyMileageBand[1]} mi
      </Text>
      <Text style={styles.members}>Members {club.memberCount ?? 0}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 20,
    gap: 8,
    padding: 18
  },
  name: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "800"
  },
  meta: {
    color: "#7DD3FC",
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize"
  },
  description: {
    color: "#E2E8F0",
    fontSize: 15,
    lineHeight: 22
  },
  metrics: {
    color: "#CBD5E1",
    fontSize: 13
  },
  members: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600"
  }
});
