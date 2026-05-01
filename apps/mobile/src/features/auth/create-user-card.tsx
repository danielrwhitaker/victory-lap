import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";

type CreateUserCardProps = {
  email: string;
  displayName: string;
  homeCity: string;
  onChangeEmail: (value: string) => void;
  onChangeDisplayName: (value: string) => void;
  onChangeHomeCity: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

export function CreateUserCard(props: CreateUserCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Create User</Text>
      <TextInput
        autoCapitalize="none"
        keyboardType="email-address"
        onChangeText={props.onChangeEmail}
        placeholder="Email"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.email}
      />
      <TextInput
        onChangeText={props.onChangeDisplayName}
        placeholder="Display name"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.displayName}
      />
      <TextInput
        onChangeText={props.onChangeHomeCity}
        placeholder="Home city"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.homeCity}
      />
      <ActionButton disabled={props.disabled} label="Create User" onPress={props.onSubmit} />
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
