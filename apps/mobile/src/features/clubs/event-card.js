import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function EventCard({ event, attendees, attending, onToggleRsvp }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: event.title }), _jsxs(Text, { style: styles.meta, children: [event.distanceKm, " km | ", event.surface, " | ", event.scheduledAt] }), _jsxs(Text, { style: styles.meta, children: ["Attendees: ", event.attendeeCount ?? attendees.length] }), _jsx(Text, { style: styles.attendees, children: attendees.length > 0 ? attendees.map((attendee) => attendee.displayName).join(", ") : "No RSVPs yet." }), _jsx(ActionButton, { label: attending ? "Cancel RSVP" : "RSVP", onPress: onToggleRsvp, tone: attending ? "secondary" : "primary" })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 8,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    meta: {
        color: "#CBD5E1",
        fontSize: 13
    },
    attendees: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 18
    }
});
