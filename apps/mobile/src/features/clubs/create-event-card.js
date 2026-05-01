import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function CreateEventCard(props) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Create Meet" }), _jsx(TextInput, { onChangeText: props.onChangeTitle, placeholder: "Meet title", placeholderTextColor: "#64748B", style: styles.input, value: props.title }), _jsx(TextInput, { onChangeText: props.onChangeScheduledAt, placeholder: "2026-04-20T18:00:00.000Z", placeholderTextColor: "#64748B", style: styles.input, value: props.scheduledAt }), _jsx(TextInput, { keyboardType: "decimal-pad", onChangeText: props.onChangeDistanceKm, placeholder: "Distance km", placeholderTextColor: "#64748B", style: styles.input, value: props.distanceKm }), _jsx(ActionButton, { disabled: props.disabled, label: props.disabled ? "Saving..." : "Save Meet", onPress: props.onSubmit })] }));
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
