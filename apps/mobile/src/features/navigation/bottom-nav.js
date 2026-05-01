import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
const athleteTabs = [
    { id: "dashboard", label: "Home", icon: "home" },
    { id: "chat", label: "Chat", icon: "chatbubble-ellipses" },
    { id: "social", label: "Social", icon: "people" },
    { id: "recruiting", label: "Next", icon: "trending-up" },
    { id: "profile", label: "Profile", icon: "person" }
];
const coachTabs = [
    { id: "dashboard", label: "Home", icon: "grid" },
    { id: "chat", label: "Chat", icon: "chatbubble-ellipses" },
    { id: "social", label: "Social", icon: "people" },
    { id: "assignments", label: "Tasks", icon: "clipboard" },
    { id: "profile", label: "Profile", icon: "person" }
];
export function BottomNav({ activeTab, coachModeEnabled = false, badgeCounts, onChangeTab }) {
    const tabs = coachModeEnabled ? coachTabs : athleteTabs;
    return (_jsx(View, { style: styles.shell, children: tabs.map((tab) => {
            const badgeCount = badgeCounts?.[tab.id] ?? 0;
            return (_jsxs(Pressable, { onPress: () => {
                    onChangeTab(tab.id);
                }, style: [styles.tab, activeTab === tab.id ? styles.tabActive : null], children: [_jsxs(View, { style: styles.iconWrap, children: [_jsx(Ionicons, { color: activeTab === tab.id ? "#F8FAFC" : "#94A3B8", name: tab.icon, size: 17 }), badgeCount > 0 ? (_jsx(View, { style: styles.badge, children: _jsx(Text, { style: styles.badgeText, children: badgeCount > 99 ? "99+" : String(badgeCount) }) })) : null] }), _jsx(Text, { style: [styles.label, activeTab === tab.id ? styles.labelActive : null], children: tab.label })] }, tab.id));
        }) }));
}
const styles = StyleSheet.create({
    shell: {
        backgroundColor: "#0B1220",
        borderTopColor: "#1E293B",
        borderTopWidth: 1,
        flexDirection: "row",
        justifyContent: "space-between",
        paddingBottom: 14,
        paddingHorizontal: 10,
        paddingTop: 10
    },
    tab: {
        alignItems: "center",
        borderRadius: 16,
        flex: 1,
        gap: 4,
        paddingVertical: 8
    },
    tabActive: {
        backgroundColor: "#1E293B"
    },
    iconWrap: {
        minHeight: 22,
        justifyContent: "center"
    },
    label: {
        color: "#94A3B8",
        fontSize: 10,
        fontWeight: "700"
    },
    labelActive: {
        color: "#F8FAFC"
    },
    badge: {
        backgroundColor: "#F97316",
        borderRadius: 999,
        minWidth: 16,
        paddingHorizontal: 4,
        paddingVertical: 1,
        position: "absolute",
        right: -10,
        top: -5
    },
    badgeText: {
        color: "#FFF7ED",
        fontSize: 9,
        fontWeight: "800",
        textAlign: "center"
    }
});
