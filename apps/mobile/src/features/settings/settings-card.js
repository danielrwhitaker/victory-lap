import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { mobileConfig } from "../../config";
import { supabase } from "../../lib/supabase";
export function SettingsCard({ apiBaseUrl, activeUserId }) {
    const [apiChecks, setApiChecks] = useState([]);
    const [apiStatus, setApiStatus] = useState("Checking API readiness...");
    useEffect(() => {
        let isMounted = true;
        async function loadReadiness() {
            try {
                const response = await fetch(`${apiBaseUrl}/setup/readiness`);
                if (!response.ok) {
                    throw new Error("API readiness endpoint unavailable.");
                }
                const payload = (await response.json());
                if (!isMounted) {
                    return;
                }
                setApiChecks(payload.checks);
                setApiStatus("API readiness loaded.");
            }
            catch (error) {
                if (!isMounted) {
                    return;
                }
                setApiChecks([]);
                setApiStatus(error instanceof Error ? error.message : "Unable to load readiness.");
            }
        }
        void loadReadiness();
        return () => {
            isMounted = false;
        };
    }, [apiBaseUrl]);
    const mobileChecks = [
        {
            id: "mobile_supabase",
            label: "Mobile Supabase",
            status: supabase ? "ready" : "action_required",
            detail: supabase
                ? "Expo Supabase client env is configured."
                : "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in apps/mobile/.env."
        },
        {
            id: "mobile_api",
            label: "Mobile API URL",
            status: mobileConfig.apiBaseUrl.includes("127.0.0.1") || mobileConfig.apiBaseUrl.includes("localhost")
                ? "action_required"
                : "ready",
            detail: mobileConfig.apiBaseUrl.includes("127.0.0.1") || mobileConfig.apiBaseUrl.includes("localhost")
                ? "Use your LAN IP in EXPO_PUBLIC_API_BASE_URL for physical-device testing."
                : `Mobile API URL is ${mobileConfig.apiBaseUrl}.`
        },
        {
            id: "eas_project",
            label: "EAS Project ID",
            status: mobileConfig.easProjectId ? "ready" : "action_required",
            detail: mobileConfig.easProjectId
                ? "EXPO_PUBLIC_EAS_PROJECT_ID is configured for development-build push."
                : "Set EXPO_PUBLIC_EAS_PROJECT_ID to enable remote push registration in development builds."
        },
        {
            id: "runtime_mode",
            label: "Runtime Mode",
            status: "ready",
            detail: Constants.appOwnership === "expo"
                ? "Running in Expo Go. Remote push is unavailable here, but local notification previews work."
                : "Running outside Expo Go. Development-build push registration can work when env is complete."
        }
    ];
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "App Settings" }), _jsxs(View, { style: styles.row, children: [_jsx(Text, { style: styles.label, children: "API Base URL" }), _jsx(Text, { style: styles.value, children: apiBaseUrl })] }), _jsxs(View, { style: styles.row, children: [_jsx(Text, { style: styles.label, children: "Active User" }), _jsx(Text, { style: styles.value, children: activeUserId ?? "None selected" })] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Mobile Readiness" }), mobileChecks.map((check) => (_jsxs(View, { style: styles.checkRow, children: [_jsxs(Text, { style: styles.checkLabel, children: [check.label, ": ", check.status === "ready" ? "Ready" : "Action required"] }), _jsx(Text, { style: styles.checkDetail, children: check.detail })] }, check.id)))] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "API Readiness" }), _jsx(Text, { style: styles.sectionMeta, children: apiStatus }), apiChecks.length ? (apiChecks.map((check) => (_jsxs(View, { style: styles.checkRow, children: [_jsxs(Text, { style: styles.checkLabel, children: [check.label, ": ", check.status === "ready" ? "Ready" : "Action required"] }), _jsx(Text, { style: styles.checkDetail, children: check.detail })] }, check.id)))) : (_jsx(Text, { style: styles.checkDetail, children: "Start the API to load backend readiness checks." }))] })] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderRadius: 18,
        padding: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: "#1F2937"
    },
    title: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "700"
    },
    row: {
        gap: 4
    },
    label: {
        color: "#94A3B8",
        fontSize: 12,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    value: {
        color: "#E2E8F0",
        fontSize: 14
    },
    section: {
        gap: 8
    },
    sectionTitle: {
        color: "#F8FAFC",
        fontSize: 14,
        fontWeight: "700"
    },
    sectionMeta: {
        color: "#94A3B8",
        fontSize: 12
    },
    checkRow: {
        gap: 2
    },
    checkLabel: {
        color: "#E2E8F0",
        fontSize: 13,
        fontWeight: "700"
    },
    checkDetail: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 18
    }
});
