import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthCard } from "../auth/auth-card";
import { SettingsCard } from "../settings/settings-card";
import { StatusPanel } from "../home/status-panel";

type AuthScreenProps = {
  authMode: "signin" | "signup";
  email: string;
  password: string;
  confirmPassword: string;
  isAuthLoading: boolean;
  statusMessage: string;
  apiBaseUrl: string;
  onChangeAuthMode: (mode: "signin" | "signup") => void;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  onSubmit: () => void;
};

export function AuthScreen(props: AuthScreenProps): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Victory Lap</Text>
        <Text style={styles.title}>One app for training, coach tasks, uploads, social momentum, and recruiting.</Text>
        <Text style={styles.subtitle}>Sign in before managing your team, recovery vitals, assignment uploads, and recruiting targets.</Text>
      </View>
      <AuthCard
        confirmPassword={props.confirmPassword}
        email={props.email}
        loading={props.isAuthLoading}
        mode={props.authMode}
        onChangeConfirmPassword={props.onChangeConfirmPassword}
        onChangeEmail={props.onChangeEmail}
        onChangePassword={props.onChangePassword}
        onSubmit={props.onSubmit}
        onToggleMode={() => {
          props.onChangeAuthMode(props.authMode === "signin" ? "signup" : "signin");
          props.onChangePassword("");
          props.onChangeConfirmPassword("");
        }}
        password={props.password}
      />
      <StatusPanel title="Status" body={props.statusMessage} />
      <SettingsCard apiBaseUrl={props.apiBaseUrl} activeUserId={null} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, padding: 20, paddingTop: 36 },
  hero: { gap: 10, paddingTop: 24 },
  eyebrow: { color: "#FDBA74", fontSize: 13, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  title: { color: "#F8FAFC", fontSize: 30, fontWeight: "800", lineHeight: 36 },
  subtitle: { color: "#CBD5E1", fontSize: 15, lineHeight: 22 }
});
