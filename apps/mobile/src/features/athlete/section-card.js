import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
export function SectionCard({ title, subtitle, children }) {
    const hasHeader = Boolean(title.trim() || subtitle);
    return (_jsxs(View, { style: styles.card, children: [hasHeader ? (_jsxs(View, { style: styles.header, children: [title.trim() ? _jsx(Text, { style: styles.title, children: title }) : null, subtitle ? _jsx(Text, { style: styles.subtitle, children: subtitle }) : null] })) : null, children] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderColor: "#1F2937",
        borderRadius: 20,
        borderWidth: 1,
        gap: 14,
        padding: 18
    },
    header: {
        gap: 4
    },
    title: {
        color: "#F8FAFC",
        fontSize: 18,
        fontWeight: "800"
    },
    subtitle: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 18
    }
});
