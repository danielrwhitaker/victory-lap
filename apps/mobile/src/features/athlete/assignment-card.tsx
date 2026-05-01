import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { CoachAssignment } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

type AssignmentCardProps = {
  assignment: CoachAssignment;
  onSubmit?: () => void;
  submitting?: boolean;
};

export function AssignmentCard({ assignment, onSubmit, submitting = false }: AssignmentCardProps): React.JSX.Element {
  const statusLabel = assignment.status.replace("_", " ");

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{assignment.title}</Text>
        <Text style={styles.badge}>{statusLabel}</Text>
      </View>
      <Text style={styles.meta}>
        Due {new Date(assignment.dueAt).toLocaleString()} | {assignment.type.replace("_", " ")} | {assignment.coachName}
      </Text>
      <Text style={styles.body}>{assignment.description}</Text>
      {assignment.notes ? <Text style={styles.notes}>Your notes: {assignment.notes}</Text> : null}
      <Text style={styles.uploads}>
        Uploads: {assignment.uploads.length > 0 ? assignment.uploads.map((upload) => upload.fileName).join(", ") : "None yet"}
      </Text>
      {onSubmit ? (
        <ActionButton
          disabled={submitting}
          label={submitting ? "Submitting..." : "Submit Update"}
          onPress={onSubmit}
          tone={assignment.status === "submitted" || assignment.status === "reviewed" ? "secondary" : "primary"}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  header: {
    alignItems: "flex-start",
    gap: 8
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  badge: {
    backgroundColor: "#1E3A2C",
    borderRadius: 999,
    color: "#86EFAC",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 6,
    textTransform: "capitalize"
  },
  meta: {
    color: "#7DD3FC",
    fontSize: 13,
    textTransform: "capitalize"
  },
  body: {
    color: "#E2E8F0",
    fontSize: 14,
    lineHeight: 20
  },
  notes: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 18
  },
  uploads: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18
  }
});
