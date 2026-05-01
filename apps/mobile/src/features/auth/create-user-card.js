import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function CreateUserCard(props) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Create User" }), _jsx(TextInput, { autoCapitalize: "none", keyboardType: "email-address", onChangeText: props.onChangeEmail, placeholder: "Email", placeholderTextColor: "#64748B", style: styles.input, value: props.email }), _jsx(TextInput, { onChangeText: props.onChangeDisplayName, placeholder: "Display name", placeholderTextColor: "#64748B", style: styles.input, value: props.displayName }), _jsx(TextInput, { onChangeText: props.onChangeHomeCity, placeholder: "Home city", placeholderTextColor: "#64748B", style: styles.input, value: props.homeCity }), _jsx(ActionButton, { disabled: props.disabled, label: "Create User", onPress: props.onSubmit })] }));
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
