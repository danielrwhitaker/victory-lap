import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
const roleOptions = [
    {
        id: "athlete",
        label: "Athlete",
        body: "The standard runner experience with profile, assignments, chat, and social."
    },
    {
        id: "coach",
        label: "Coach",
        body: "Adds roster management, group filters, and assignment targeting tools."
    },
    {
        id: "organizer",
        label: "Deal Partner",
        body: "Exposes verified deal publishing and application review surfaces."
    },
    {
        id: "admin",
        label: "Admin",
        body: "Shows moderation, verification, and admin activity tools."
    }
];
const presentationOptions = [
    {
        id: "preview",
        label: "Preview",
        body: "Keeps helper panels, fuller explainer copy, and the broader QA surface."
    },
    {
        id: "showcase",
        label: "Showcase",
        body: "Uses polished copy with cleaner chrome for demos and screen recordings."
    },
    {
        id: "release",
        label: "Release",
        body: "Uses the stripped-down customer presentation and hides NIL surfaces."
    }
];
export function DevOptionsScreen(props) {
    const [isPresentationMenuOpen, setIsPresentationMenuOpen] = useState(false);
    const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
    const activePresentationOption = useMemo(() => presentationOptions.find((option) => option.id === props.presentationMode) ?? presentationOptions[0], [props.presentationMode]);
    const activeRoleOption = useMemo(() => roleOptions.find((option) => option.id === props.activeRole) ?? roleOptions[0], [props.activeRole]);
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Dev Options" }), _jsx(StatusPanel, { title: "Preview controls", body: `These settings only affect this device session. Current build: ${props.buildVariant}. Default presentation: ${props.defaultPresentationMode}.` }), _jsx(SectionCard, { title: "Presentation Mode", subtitle: "Swap between preview, showcase, and release behavior without reinstalling a different build.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                setIsPresentationMenuOpen((current) => !current);
                            }, style: styles.dropdownButton, children: [_jsxs(View, { style: styles.dropdownCopy, children: [_jsx(Text, { style: styles.dropdownLabel, children: "Mode" }), _jsx(Text, { style: styles.dropdownValue, children: activePresentationOption.label }), _jsx(Text, { style: styles.dropdownBody, children: activePresentationOption.body })] }), _jsx(Ionicons, { color: "#CBD5E1", name: isPresentationMenuOpen ? "chevron-up" : "chevron-down", size: 18 })] }), isPresentationMenuOpen ? (_jsx(View, { style: styles.optionList, children: presentationOptions.map((option) => {
                                const isActive = option.id === props.presentationMode;
                                return (_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                        props.onChangePresentationMode(option.id);
                                        setIsPresentationMenuOpen(false);
                                    }, style: [styles.optionCard, isActive ? styles.optionCardActive : null], children: [_jsx(Text, { style: [styles.optionTitle, isActive ? styles.optionTitleActive : null], children: option.label }), _jsx(Text, { style: styles.optionBody, children: option.body })] }, option.id));
                            }) })) : null] }) }), _jsx(SectionCard, { title: "Active Preview Role", subtitle: "Pick a role to immediately swap the preview navigation and screen controls.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                setIsRoleMenuOpen((current) => !current);
                            }, style: styles.dropdownButton, children: [_jsxs(View, { style: styles.dropdownCopy, children: [_jsx(Text, { style: styles.dropdownLabel, children: "Role" }), _jsx(Text, { style: styles.dropdownValue, children: activeRoleOption.label }), _jsx(Text, { style: styles.dropdownBody, children: activeRoleOption.body })] }), _jsx(Ionicons, { color: "#CBD5E1", name: isRoleMenuOpen ? "chevron-up" : "chevron-down", size: 18 })] }), isRoleMenuOpen ? (_jsx(View, { style: styles.optionList, children: roleOptions.map((option) => {
                                const isActive = option.id === props.activeRole;
                                return (_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                        props.onChangeRole(option.id);
                                        setIsRoleMenuOpen(false);
                                    }, style: [styles.optionCard, isActive ? styles.optionCardActive : null], children: [_jsx(Text, { style: [styles.optionTitle, isActive ? styles.optionTitleActive : null], children: option.label }), _jsx(Text, { style: styles.optionBody, children: option.body })] }, option.id));
                            }) })) : null] }) }), _jsx(SectionCard, { title: "Preview Utilities", subtitle: "Keep helper panels visible when you want QA context, or reset back to the build-default presentation and athlete role.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(View, { style: styles.utilityCard, children: [_jsxs(View, { style: styles.utilityCopy, children: [_jsx(Text, { style: styles.utilityTitle, children: "System Panels" }), _jsx(Text, { style: styles.utilityBody, children: props.showOperationalPanels
                                                ? "Status, notification, and readiness helper panels are visible."
                                                : "Operational helper panels are hidden for a cleaner product pass." })] }), _jsx(ActionButton, { label: props.showOperationalPanels ? "Hide Panels" : "Show Panels", onPress: props.onToggleOperationalPanels, tone: "secondary" })] }), _jsx(ActionButton, { label: "Reset Preview Overrides", onPress: props.onReset, tone: "secondary" })] }) })] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 14 },
    dropdownButton: {
        alignItems: "center",
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: "row",
        gap: 16,
        justifyContent: "space-between",
        padding: 14
    },
    dropdownCopy: {
        flex: 1,
        gap: 4
    },
    dropdownLabel: {
        color: "#94A3B8",
        fontSize: 12,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    dropdownValue: {
        color: "#F8FAFC",
        fontSize: 16,
        fontWeight: "800"
    },
    dropdownBody: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 19
    },
    optionList: {
        gap: 10
    },
    optionCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 6,
        padding: 14
    },
    optionCardActive: {
        borderColor: "#F97316",
        backgroundColor: "#172033"
    },
    optionTitle: {
        color: "#E2E8F0",
        fontSize: 14,
        fontWeight: "800"
    },
    optionTitleActive: {
        color: "#FFF7ED"
    },
    optionBody: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 18
    },
    utilityCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 12,
        padding: 14
    },
    utilityCopy: {
        gap: 4
    },
    utilityTitle: {
        color: "#F8FAFC",
        fontSize: 15,
        fontWeight: "800"
    },
    utilityBody: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 19
    }
});
