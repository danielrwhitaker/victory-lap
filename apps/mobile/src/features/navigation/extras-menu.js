import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
export function ExtrasMenu({ visible, activeTab, items, onClose, onSelect }) {
    return (_jsx(Modal, { animationType: "fade", onRequestClose: onClose, transparent: true, visible: visible, children: _jsxs(View, { style: styles.overlay, children: [_jsx(Pressable, { onPress: onClose, style: StyleSheet.absoluteFill }), _jsxs(View, { style: styles.sheet, children: [_jsxs(View, { style: styles.header, children: [_jsx(Text, { style: styles.title, children: "Extras" }), _jsx(Pressable, { accessibilityRole: "button", onPress: onClose, style: styles.closeButton, children: _jsx(Ionicons, { color: "#CBD5E1", name: "close", size: 18 }) })] }), _jsx(View, { style: styles.stack, children: items.map((item) => (_jsxs(Pressable, { onPress: () => {
                                    onSelect(item.id);
                                    onClose();
                                }, style: [styles.item, activeTab === item.id ? styles.itemActive : null], children: [_jsxs(View, { style: styles.itemLabel, children: [_jsx(Ionicons, { color: activeTab === item.id ? "#F8FAFC" : "#94A3B8", name: item.icon, size: 18 }), _jsx(Text, { style: [styles.itemText, activeTab === item.id ? styles.itemTextActive : null], children: item.label })] }), item.badgeCount ? (_jsx(View, { style: styles.badge, children: _jsx(Text, { style: styles.badgeText, children: item.badgeCount > 99 ? "99+" : String(item.badgeCount) }) })) : null] }, item.id))) })] })] }) }));
}
const styles = StyleSheet.create({
    overlay: {
        backgroundColor: "rgba(2, 6, 23, 0.62)",
        flex: 1,
        justifyContent: "flex-start",
        paddingTop: 72
    },
    sheet: {
        alignSelf: "flex-start",
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 20,
        borderWidth: 1,
        marginLeft: 14,
        padding: 14,
        width: 264
    },
    header: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 10
    },
    title: {
        color: "#F8FAFC",
        fontSize: 18,
        fontWeight: "800"
    },
    closeButton: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderRadius: 12,
        height: 32,
        justifyContent: "center",
        width: 32
    },
    stack: {
        gap: 8
    },
    item: {
        alignItems: "center",
        borderRadius: 14,
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 12,
        paddingVertical: 12
    },
    itemActive: {
        backgroundColor: "#1E293B"
    },
    itemLabel: {
        alignItems: "center",
        flexDirection: "row",
        gap: 10
    },
    itemText: {
        color: "#CBD5E1",
        fontSize: 14,
        fontWeight: "700"
    },
    itemTextActive: {
        color: "#F8FAFC"
    },
    badge: {
        backgroundColor: "#F97316",
        borderRadius: 999,
        minWidth: 24,
        paddingHorizontal: 7,
        paddingVertical: 4
    },
    badgeText: {
        color: "#FFF7ED",
        fontSize: 11,
        fontWeight: "800",
        textAlign: "center"
    }
});
