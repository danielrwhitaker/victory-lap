import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";

type AuthCardProps = {
  mode: "signin" | "signup";
  email: string;
  password: string;
  confirmPassword: string;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  onSubmit: () => void;
  onToggleMode: () => void;
  loading?: boolean;
};

export function AuthCard(props: AuthCardProps): React.JSX.Element {
  const isSignUp = props.mode === "signup";

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{isSignUp ? "Create Account" : "Sign In"}</Text>
        <Text style={styles.subtitle}>
          {isSignUp
            ? "Create a runner account with email and password."
            : "Sign in to manage clubs, events, and provider connections."}
        </Text>
      </View>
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
        autoCapitalize="none"
        onChangeText={props.onChangePassword}
        placeholder="Password"
        placeholderTextColor="#64748B"
        secureTextEntry
        style={styles.input}
        value={props.password}
      />
      {isSignUp ? (
        <TextInput
          autoCapitalize="none"
          onChangeText={props.onChangeConfirmPassword}
          placeholder="Confirm password"
          placeholderTextColor="#64748B"
          secureTextEntry
          style={styles.input}
          value={props.confirmPassword}
        />
      ) : null}
      <ActionButton
        disabled={props.loading}
        label={props.loading ? "Working..." : isSignUp ? "Create Account" : "Sign In"}
        onPress={props.onSubmit}
      />
      <Pressable onPress={props.onToggleMode} style={styles.modeLink}>
        <Text style={styles.modeLinkText}>
          {isSignUp ? "Already have an account? Sign in" : "Need an account? Create one"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 16
  },
  header: {
    gap: 6
  },
  title: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "700"
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 20
  },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  modeLink: {
    alignSelf: "center",
    paddingVertical: 6
  },
  modeLinkText: {
    color: "#7DD3FC",
    fontSize: 14,
    fontWeight: "600"
  }
});
