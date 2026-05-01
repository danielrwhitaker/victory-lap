import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "../home/action-button";
function formatDate(value) {
    if (!value) {
        return "Not available";
    }
    return new Date(value).toLocaleString();
}
export function ProviderStatusCard({ account, onConnect, onSync, isSyncing = false }) {
    if (!account) {
        return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Strava Connection" }), _jsx(Text, { style: styles.stateDisconnected, children: "Not connected" }), _jsx(Text, { style: styles.detail, children: "Authorize Strava to import runs for the current user." }), onConnect ? _jsx(ActionButton, { label: "Connect Strava", onPress: onConnect }) : null] }));
    }
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Strava Connection" }), _jsx(Text, { style: styles.stateConnected, children: "Connected" }), _jsxs(Text, { style: styles.detail, children: ["Athlete ID: ", account.providerAthleteId ?? "Unknown"] }), _jsxs(Text, { style: styles.detail, children: ["Sync status: ", account.syncStatus] }), _jsxs(Text, { style: styles.detail, children: ["Last synced: ", formatDate(account.lastSyncedAt)] }), _jsxs(Text, { style: styles.detail, children: ["Token expires: ", formatDate(account.expiresAt)] }), onSync ? _jsx(ActionButton, { disabled: isSyncing, label: isSyncing ? "Syncing..." : "Sync Strava", onPress: onSync }) : null] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#1E293B",
        borderRadius: 18,
        padding: 16,
        gap: 8
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    stateConnected: {
        color: "#34D399",
        fontSize: 15,
        fontWeight: "700"
    },
    stateDisconnected: {
        color: "#F97316",
        fontSize: 15,
        fontWeight: "700"
    },
    detail: {
        color: "#CBD5E1",
        fontSize: 14,
        lineHeight: 20
    }
});
