import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthCard } from "../auth/auth-card";
import { SettingsCard } from "../settings/settings-card";
import { StatusPanel } from "../home/status-panel";
export function AuthScreen(props) {
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsxs(View, { style: styles.hero, children: [_jsx(Text, { style: styles.eyebrow, children: "Victory Lap" }), _jsx(Text, { style: styles.title, children: "One app for training, coach tasks, uploads, social momentum, and recruiting." }), _jsx(Text, { style: styles.subtitle, children: "Sign in before managing your team, recovery vitals, assignment uploads, and recruiting targets." })] }), _jsx(AuthCard, { confirmPassword: props.confirmPassword, email: props.email, loading: props.isAuthLoading, mode: props.authMode, onChangeConfirmPassword: props.onChangeConfirmPassword, onChangeEmail: props.onChangeEmail, onChangePassword: props.onChangePassword, onSubmit: props.onSubmit, onToggleMode: () => {
                    props.onChangeAuthMode(props.authMode === "signin" ? "signup" : "signin");
                    props.onChangePassword("");
                    props.onChangeConfirmPassword("");
                }, password: props.password }), _jsx(StatusPanel, { title: "Status", body: props.statusMessage }), _jsx(SettingsCard, { apiBaseUrl: props.apiBaseUrl, activeUserId: null })] }));
}
const styles = StyleSheet.create({
    content: { gap: 20, padding: 20, paddingTop: 36 },
    hero: { gap: 10, paddingTop: 24 },
    eyebrow: { color: "#FDBA74", fontSize: 13, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
    title: { color: "#F8FAFC", fontSize: 30, fontWeight: "800", lineHeight: 36 },
    subtitle: { color: "#CBD5E1", fontSize: 15, lineHeight: 22 }
});
