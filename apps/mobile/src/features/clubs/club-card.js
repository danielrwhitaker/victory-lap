import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
export function ClubCard({ club }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.name, children: club.name }), _jsxs(Text, { style: styles.meta, children: [club.city, " | ", club.skillBand, " | ", club.visibility] }), _jsx(Text, { style: styles.description, children: club.description }), _jsxs(Text, { style: styles.metrics, children: ["Pace ", club.typicalPaceMinPerMile[0], "-", club.typicalPaceMinPerMile[1], " min/mi | Mileage", " ", club.weeklyMileageBand[0], "-", club.weeklyMileageBand[1], " mi"] }), _jsxs(Text, { style: styles.members, children: ["Members ", club.memberCount ?? 0] })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#1E293B",
        borderRadius: 20,
        gap: 8,
        padding: 18
    },
    name: {
        color: "#F8FAFC",
        fontSize: 20,
        fontWeight: "800"
    },
    meta: {
        color: "#7DD3FC",
        fontSize: 14,
        fontWeight: "600",
        textTransform: "capitalize"
    },
    description: {
        color: "#E2E8F0",
        fontSize: 15,
        lineHeight: 22
    },
    metrics: {
        color: "#CBD5E1",
        fontSize: 13
    },
    members: {
        color: "#94A3B8",
        fontSize: 13,
        fontWeight: "600"
    }
});
