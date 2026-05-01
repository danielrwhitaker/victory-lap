import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";

type CreateEventCardProps = {
  title: string;
  scheduledAt: string;
  distanceKm: string;
  onChangeTitle: (value: string) => void;
  onChangeScheduledAt: (value: string) => void;
  onChangeDistanceKm: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

export function CreateEventCard(props: CreateEventCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Create Meet</Text>
      <TextInput onChangeText={props.onChangeTitle} placeholder="Meet title" placeholderTextColor="#64748B" style={styles.input} value={props.title} />
      <TextInput onChangeText={props.onChangeScheduledAt} placeholder="2026-04-20T18:00:00.000Z" placeholderTextColor="#64748B" style={styles.input} value={props.scheduledAt} />
      <TextInput keyboardType="decimal-pad" onChangeText={props.onChangeDistanceKm} placeholder="Distance km" placeholderTextColor="#64748B" style={styles.input} value={props.distanceKm} />
      <ActionButton disabled={props.disabled} label={props.disabled ? "Saving..." : "Save Meet"} onPress={props.onSubmit} />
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
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 12
  }
});
