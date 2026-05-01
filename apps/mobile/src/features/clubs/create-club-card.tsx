import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";

type CreateClubCardProps = {
  name: string;
  description: string;
  city: string;
  onChangeName: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeCity: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

export function CreateClubCard(props: CreateClubCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Create Team</Text>
      <TextInput onChangeText={props.onChangeName} placeholder="Team name" placeholderTextColor="#64748B" style={styles.input} value={props.name} />
      <TextInput onChangeText={props.onChangeDescription} placeholder="Description" placeholderTextColor="#64748B" style={styles.input} value={props.description} />
      <TextInput onChangeText={props.onChangeCity} placeholder="City" placeholderTextColor="#64748B" style={styles.input} value={props.city} />
      <ActionButton disabled={props.disabled} label={props.disabled ? "Saving..." : "Save Team"} onPress={props.onSubmit} />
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
