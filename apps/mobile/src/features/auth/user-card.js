import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text } from "react-native";
export function UserCard({ user, selected, onPress }) {
    return (_jsxs(Pressable, { onPress: onPress, style: ({ pressed }) => [styles.card, selected ? styles.selected : null, pressed ? styles.pressed : null], children: [_jsx(Text, { style: styles.name, children: user.displayName }), _jsx(Text, { style: styles.meta, children: user.email }), _jsx(Text, { style: styles.meta, children: user.homeCity })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 16,
        padding: 14,
        gap: 4,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    selected: {
        borderColor: "#F97316",
        backgroundColor: "#1F2937"
    },
    pressed: {
        opacity: 0.9
    },
    name: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    meta: {
        color: "#CBD5E1",
        fontSize: 13
    }
});
