import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
export function StatusPanel({ title, body }) {
    return (_jsxs(View, { style: styles.panel, children: [_jsx(Text, { style: styles.title, children: title }), _jsx(Text, { style: styles.body, children: body })] }));
}
const styles = StyleSheet.create({
    panel: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 6,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    body: {
        color: "#CBD5E1",
        fontSize: 14,
        lineHeight: 20
    }
});
