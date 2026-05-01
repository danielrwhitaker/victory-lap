import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
export function StatCard({ label, value, detail }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.label, children: label }), _jsx(Text, { style: styles.value, children: value }), _jsx(Text, { style: styles.detail, children: detail })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 6,
        borderWidth: 1,
        borderColor: "#1E293B"
    },
    label: {
        color: "#94A3B8",
        fontSize: 12,
        fontWeight: "600",
        textTransform: "uppercase"
    },
    value: {
        color: "#F8FAFC",
        fontSize: 26,
        fontWeight: "800"
    },
    detail: {
        color: "#CBD5E1",
        fontSize: 14
    }
});
