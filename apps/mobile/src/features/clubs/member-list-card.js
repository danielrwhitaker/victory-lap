import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
export function MemberListCard({ members, ownerUserId, activeUserId, onTransferOwnership, onRemoveMember }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Team Roster" }), members.length > 0 ? (members.map((member) => (_jsxs(View, { style: styles.row, children: [_jsx(Text, { style: styles.name, children: member.displayName }), _jsxs(Text, { style: styles.meta, children: [member.homeCity, " | ", member.role] }), activeUserId === ownerUserId && member.userId !== ownerUserId ? (_jsxs(View, { style: styles.actions, children: [onTransferOwnership ? (_jsx(Text, { style: styles.action, onPress: () => onTransferOwnership(member.userId), children: "Make Owner" })) : null, onRemoveMember ? (_jsx(Text, { style: styles.action, onPress: () => onRemoveMember(member.userId), children: "Remove" })) : null] })) : null] }, member.userId)))) : (_jsx(Text, { style: styles.empty, children: "No athletes loaded." }))] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    row: {
        gap: 2
    },
    name: {
        color: "#E2E8F0",
        fontSize: 14,
        fontWeight: "700"
    },
    meta: {
        color: "#94A3B8",
        fontSize: 13
    },
    actions: {
        flexDirection: "row",
        gap: 14
    },
    action: {
        color: "#F97316",
        fontSize: 13,
        fontWeight: "700"
    },
    empty: {
        color: "#94A3B8",
        fontSize: 14
    }
});
