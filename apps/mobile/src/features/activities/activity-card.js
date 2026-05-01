import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
function formatDistance(distanceMeters) {
    return `${(distanceMeters / 1000).toFixed(1)} km`;
}
function formatStartedAt(startedAt) {
    const date = new Date(startedAt);
    if (Number.isNaN(date.getTime())) {
        return "Unknown date";
    }
    return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}
function formatPace(secondsPerKm) {
    const minutes = Math.floor(secondsPerKm / 60);
    const seconds = secondsPerKm % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}
export function ActivityCard({ activity }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: activity.title }), _jsx(Text, { style: styles.date, children: formatStartedAt(activity.startedAt) }), _jsxs(Text, { style: styles.meta, children: [formatDistance(activity.distanceMeters), " | ", formatPace(activity.averagePaceSecondsPerKm)] }), _jsxs(Text, { style: styles.detail, children: [activity.elevationGainMeters, " m gain | ", activity.averageHeartRate ?? "N/A", " avg HR"] })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 6,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    title: {
        color: "#F8FAFC",
        fontSize: 18,
        fontWeight: "700"
    },
    date: {
        color: "#94A3B8",
        fontSize: 13
    },
    meta: {
        color: "#FBBF24",
        fontSize: 14,
        fontWeight: "600"
    },
    detail: {
        color: "#CBD5E1",
        fontSize: 14
    }
});
