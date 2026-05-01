import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function AuthCard(props) {
    const isSignUp = props.mode === "signup";
    return (_jsxs(View, { style: styles.card, children: [_jsxs(View, { style: styles.header, children: [_jsx(Text, { style: styles.title, children: isSignUp ? "Create Account" : "Sign In" }), _jsx(Text, { style: styles.subtitle, children: isSignUp
                            ? "Create a runner account with email and password."
                            : "Sign in to manage clubs, events, and provider connections." })] }), _jsx(TextInput, { autoCapitalize: "none", keyboardType: "email-address", onChangeText: props.onChangeEmail, placeholder: "Email", placeholderTextColor: "#64748B", style: styles.input, value: props.email }), _jsx(TextInput, { autoCapitalize: "none", onChangeText: props.onChangePassword, placeholder: "Password", placeholderTextColor: "#64748B", secureTextEntry: true, style: styles.input, value: props.password }), isSignUp ? (_jsx(TextInput, { autoCapitalize: "none", onChangeText: props.onChangeConfirmPassword, placeholder: "Confirm password", placeholderTextColor: "#64748B", secureTextEntry: true, style: styles.input, value: props.confirmPassword })) : null, _jsx(ActionButton, { disabled: props.loading, label: props.loading ? "Working..." : isSignUp ? "Create Account" : "Sign In", onPress: props.onSubmit }), _jsx(Pressable, { onPress: props.onToggleMode, style: styles.modeLink, children: _jsx(Text, { style: styles.modeLinkText, children: isSignUp ? "Already have an account? Sign in" : "Need an account? Create one" }) })] }));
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
