import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function AssignmentCard({ assignment, onSubmit, submitting = false }) {
    const statusLabel = assignment.status.replace("_", " ");
    return (_jsxs(View, { style: styles.card, children: [_jsxs(View, { style: styles.header, children: [_jsx(Text, { style: styles.title, children: assignment.title }), _jsx(Text, { style: styles.badge, children: statusLabel })] }), _jsxs(Text, { style: styles.meta, children: ["Due ", new Date(assignment.dueAt).toLocaleString(), " | ", assignment.type.replace("_", " "), " | ", assignment.coachName] }), _jsx(Text, { style: styles.body, children: assignment.description }), assignment.notes ? _jsxs(Text, { style: styles.notes, children: ["Your notes: ", assignment.notes] }) : null, _jsxs(Text, { style: styles.uploads, children: ["Uploads: ", assignment.uploads.length > 0 ? assignment.uploads.map((upload) => upload.fileName).join(", ") : "None yet"] }), onSubmit ? (_jsx(ActionButton, { disabled: submitting, label: submitting ? "Submitting..." : "Submit Update", onPress: onSubmit, tone: assignment.status === "submitted" || assignment.status === "reviewed" ? "secondary" : "primary" })) : null] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderColor: "#1F2937",
        borderRadius: 18,
        borderWidth: 1,
        gap: 10,
        padding: 16
    },
    header: {
        alignItems: "flex-start",
        gap: 8
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "800"
    },
    badge: {
        backgroundColor: "#1E3A2C",
        borderRadius: 999,
        color: "#86EFAC",
        overflow: "hidden",
        paddingHorizontal: 10,
        paddingVertical: 6,
        textTransform: "capitalize"
    },
    meta: {
        color: "#7DD3FC",
        fontSize: 13,
        textTransform: "capitalize"
    },
    body: {
        color: "#E2E8F0",
        fontSize: 14,
        lineHeight: 20
    },
    notes: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 18
    },
    uploads: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 18
    }
});
