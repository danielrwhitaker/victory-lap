import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
import { SectionCard } from "./section-card";
function Metric({ label, value }) {
    return (_jsxs(View, { style: styles.metric, children: [_jsx(Text, { style: styles.metricLabel, children: label }), _jsx(Text, { style: styles.metricValue, children: value })] }));
}
export function VitalsCard({ vitals }) {
    return (_jsxs(SectionCard, { title: "Vitals", subtitle: vitals ? "Daily readiness and recovery snapshot." : "Save your first vitals entry to unlock readiness tracking.", children: [_jsxs(View, { style: styles.metricsGrid, children: [_jsx(Metric, { label: "Resting HR", value: vitals?.restingHeartRate ? `${vitals.restingHeartRate} bpm` : "--" }), _jsx(Metric, { label: "Sleep", value: vitals?.sleepHours ? `${vitals.sleepHours.toFixed(1)} h` : "--" }), _jsx(Metric, { label: "Hydration", value: vitals?.hydrationLiters ? `${vitals.hydrationLiters.toFixed(1)} L` : "--" }), _jsx(Metric, { label: "Soreness", value: vitals ? `${vitals.sorenessLevel}/10` : "--" })] }), _jsxs(View, { style: styles.footer, children: [_jsxs(Text, { style: styles.footerText, children: ["Stress: ", vitals?.stressLevel ?? "--"] }), _jsxs(Text, { style: styles.footerText, children: ["Injury: ", vitals?.injuryStatus ?? "--"] })] })] }));
}
const styles = StyleSheet.create({
    metricsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10
    },
    metric: {
        backgroundColor: "#0F172A",
        borderRadius: 16,
        gap: 4,
        minWidth: "47%",
        padding: 14
    },
    metricLabel: {
        color: "#94A3B8",
        fontSize: 12,
        fontWeight: "600",
        textTransform: "uppercase"
    },
    metricValue: {
        color: "#F8FAFC",
        fontSize: 20,
        fontWeight: "800"
    },
    footer: {
        flexDirection: "row",
        gap: 16
    },
    footerText: {
        color: "#CBD5E1",
        fontSize: 13,
        textTransform: "capitalize"
    }
});
