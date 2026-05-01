import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
export function AppShellHeader({ title, subtitle, onOpenMenu, utilityActionIcon, utilityActionLabel, onPressUtilityAction, rightActionIcon, rightActionLabel, rightActionBadgeCount, onPressRightAction }) {
    return (_jsxs(View, { style: styles.shell, children: [_jsx(Pressable, { accessibilityRole: "button", onPress: onOpenMenu, style: styles.menuButton, children: _jsx(Ionicons, { color: "#F8FAFC", name: "menu", size: 20 }) }), _jsxs(View, { style: styles.copy, children: [_jsx(Text, { numberOfLines: 1, style: styles.title, children: title }), subtitle ? (_jsx(Text, { numberOfLines: 1, style: styles.subtitle, children: subtitle })) : null] }), _jsxs(View, { style: styles.actionRow, children: [utilityActionIcon && onPressUtilityAction ? (_jsx(Pressable, { accessibilityLabel: utilityActionLabel, accessibilityRole: "button", onPress: onPressUtilityAction, style: styles.actionButton, children: _jsx(Ionicons, { color: "#F8FAFC", name: utilityActionIcon, size: 20 }) })) : null, rightActionIcon && onPressRightAction ? (_jsxs(Pressable, { accessibilityLabel: rightActionLabel, accessibilityRole: "button", onPress: onPressRightAction, style: styles.actionButton, children: [_jsx(Ionicons, { color: "#F8FAFC", name: rightActionIcon, size: 20 }), rightActionBadgeCount && rightActionBadgeCount > 0 ? (_jsx(View, { style: styles.badge, children: _jsx(Text, { style: styles.badgeLabel, children: rightActionBadgeCount > 9 ? "9+" : String(rightActionBadgeCount) }) })) : null] })) : null] })] }));
}
const styles = StyleSheet.create({
    shell: {
        alignItems: "center",
        backgroundColor: "#0B1220",
        borderBottomColor: "#1E293B",
        borderBottomWidth: 1,
        flexDirection: "row",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12
    },
    menuButton: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderColor: "#233047",
        borderRadius: 14,
        borderWidth: 1,
        height: 42,
        justifyContent: "center",
        width: 42
    },
    actionButton: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderColor: "#233047",
        borderRadius: 14,
        borderWidth: 1,
        height: 42,
        justifyContent: "center",
        position: "relative",
        width: 42
    },
    actionRow: {
        flexDirection: "row",
        gap: 10
    },
    badge: {
        alignItems: "center",
        backgroundColor: "#F97316",
        borderColor: "#0B1220",
        borderRadius: 9,
        borderWidth: 2,
        justifyContent: "center",
        minWidth: 18,
        paddingHorizontal: 4,
        position: "absolute",
        right: -3,
        top: -4
    },
    badgeLabel: {
        color: "#FFF7ED",
        fontSize: 10,
        fontWeight: "800"
    },
    copy: {
        flex: 1,
        gap: 2
    },
    title: {
        color: "#F8FAFC",
        fontSize: 18,
        fontWeight: "800"
    },
    subtitle: {
        color: "#94A3B8",
        fontSize: 12,
        fontWeight: "600"
    }
});
