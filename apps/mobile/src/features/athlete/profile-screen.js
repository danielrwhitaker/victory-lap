import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { ProfileEditorCard } from "../settings/profile-editor-card";
import { ProviderStatusCard } from "../settings/provider-status-card";
import { SettingsCard } from "../settings/settings-card";
import { SectionCard } from "./section-card";
function formatVerificationLabel(verification) {
    if (!verification) {
        return "No coach verification on file";
    }
    return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}
function formatNilVerificationLabel(verification) {
    if (!verification) {
        return "No deal partner verification on file";
    }
    return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}
export function ProfileScreen(props) {
    const runtimeConfig = useMobileRuntimeConfig();
    const isVerifiedCoach = props.showCoachSections && props.coachVerification?.status === "verified";
    const isVerifiedNilPartner = props.showNilPartnerSections && props.nilPartnerVerification?.status === "verified";
    const isReleaseVariant = runtimeConfig.isReleasePresentation;
    const showOperationalPanels = !isReleaseVariant && props.showOperationalPanels;
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Profile" }), props.activeUser ? (_jsx(ProfileEditorCard, { disabled: props.isProfileSaving, displayName: props.displayName, email: props.activeUser.email, homeCity: props.homeCity, onChangeDisplayName: props.onChangeDisplayName, onChangeHomeCity: props.onChangeHomeCity, onToggleShareOnlineStatus: props.onToggleShareOnlineStatus, onChangeWeeklyMileageTarget: props.onChangeWeeklyMileageTarget, onSave: props.onSaveProfile, shareOnlineStatus: props.shareOnlineStatus, weeklyMileageTarget: props.weeklyMileageTarget })) : null, props.showCoachSections ? (_jsxs(SectionCard, { title: "Coach Verification", subtitle: isReleaseVariant ? undefined : "Verified coaches can publish standards and review athlete PBs.", children: [_jsx(Text, { style: styles.meta, children: formatVerificationLabel(props.coachVerification) }), props.coachVerification?.notes ? _jsx(Text, { style: styles.body, children: props.coachVerification.notes }) : null, !isVerifiedCoach ? (_jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: props.onChangeCoachOrganizationName, placeholder: "Organization or team", placeholderTextColor: "#64748B", style: styles.input, value: props.coachOrganizationName }), _jsx(View, { style: styles.choiceRow, children: _jsx(ActionButton, { label: `Level: ${props.coachVerificationLevel === "college" ? "College" : "Pro"}`, onPress: () => {
                                        props.onChangeCoachVerificationLevel(props.coachVerificationLevel === "college" ? "pro" : "college");
                                    }, tone: "secondary" }) }), _jsx(TextInput, { onChangeText: props.onChangeCoachTitle, placeholder: "Coaching title", placeholderTextColor: "#64748B", style: styles.input, value: props.coachTitle }), _jsx(TextInput, { multiline: true, onChangeText: props.onChangeCoachVerificationNotes, placeholder: "Proof details, directory links, or verification notes", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.coachVerificationNotes }), _jsx(ActionButton, { disabled: props.isCoachVerificationSaving, label: props.isCoachVerificationSaving ? "Submitting..." : "Request Verification", onPress: props.onSubmitCoachVerificationRequest })] })) : null] })) : null, props.showNilPartnerSections ? (_jsxs(SectionCard, { title: "Deal Partner Verification", subtitle: isReleaseVariant ? undefined : "Verified partners can publish NIL deals, review applications, and manage delivery.", children: [_jsx(Text, { style: styles.meta, children: formatNilVerificationLabel(props.nilPartnerVerification) }), props.nilPartnerVerification?.notes ? _jsx(Text, { style: styles.body, children: props.nilPartnerVerification.notes }) : null, !isVerifiedNilPartner ? (_jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: props.onChangeNilOrganizationName, placeholder: "Organization name", placeholderTextColor: "#64748B", style: styles.input, value: props.nilOrganizationName }), _jsx(TextInput, { onChangeText: props.onChangeNilTitle, placeholder: "Your role or title", placeholderTextColor: "#64748B", style: styles.input, value: props.nilTitle }), _jsx(TextInput, { onChangeText: props.onChangeNilWebsite, placeholder: "Website", placeholderTextColor: "#64748B", style: styles.input, value: props.nilWebsite }), _jsx(TextInput, { multiline: true, onChangeText: props.onChangeNilNotes, placeholder: "Verification notes, public proof, or campaign context", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.nilNotes }), _jsx(ActionButton, { disabled: props.isNilPartnerVerificationSaving, label: props.isNilPartnerVerificationSaving ? "Submitting..." : "Request Deal Partner Verification", onPress: props.onSubmitNilPartnerVerificationRequest })] })) : (_jsx(Text, { style: styles.body, children: "Your deal partner account is verified. Use the NIL Deals tab to publish deals, review applicants, and manage delivery." }))] })) : null, props.showAthleteSections ? (_jsx(SectionCard, { title: "Safety Reports", subtitle: isReleaseVariant ? undefined : "Track moderation reports and outcomes.", children: _jsx(View, { style: styles.stack, children: props.myContentReports.length ? (props.myContentReports.map((report) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewAthlete, children: report.targetType.replaceAll("_", " ") }), _jsx(Text, { style: styles.reviewMark, children: report.targetSummary }), _jsxs(Text, { style: styles.meta, children: ["Status: ", report.status.replaceAll("_", " ").toUpperCase()] }), _jsxs(Text, { style: styles.body, children: ["Reason: ", report.reason] }), report.details ? _jsx(Text, { style: styles.body, children: report.details }) : null, report.reviewedNotes ? _jsxs(Text, { style: styles.body, children: ["Support note: ", report.reviewedNotes] }) : null] }, report.id)))) : (_jsx(Text, { style: styles.body, children: "You have not submitted any moderation reports yet." })) }) })) : null, isVerifiedCoach ? (_jsx(SectionCard, { title: "Pending PB Reviews", subtitle: isReleaseVariant ? undefined : "Marks from your team ready for review.", children: _jsx(View, { style: styles.stack, children: props.pendingPersonalBestReviews.length ? (props.pendingPersonalBestReviews.map((review) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewAthlete, children: review.athleteName }), _jsxs(Text, { style: styles.reviewMark, children: [review.eventName, " | ", review.mark] }), review.season ? _jsx(Text, { style: styles.body, children: review.season }) : null, review.sourceNote ? _jsx(Text, { style: styles.body, children: review.sourceNote }) : null, _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingPersonalBestId === review.id, label: props.reviewingPersonalBestId === review.id ? "Working..." : "Verify", onPress: () => {
                                            props.onReviewPersonalBest(review.id, "verified");
                                        } }), _jsx(ActionButton, { disabled: props.reviewingPersonalBestId === review.id, label: "Reject", onPress: () => {
                                            props.onReviewPersonalBest(review.id, "rejected");
                                        }, tone: "secondary" })] })] }, review.id)))) : (_jsx(Text, { style: styles.body, children: "No pending team PB reviews right now." })) }) })) : null, props.showAthleteSections ? (_jsx(SectionCard, { title: "Verified Personal Bests", subtitle: isReleaseVariant ? undefined : "Verified marks for recruiting and team use.", children: _jsx(View, { style: styles.stack, children: props.personalBests.length ? (props.personalBests.map((personalBest) => (_jsxs(View, { style: styles.personalBestCard, children: [_jsx(Text, { style: styles.personalBestEvent, children: personalBest.eventName }), _jsx(Text, { style: styles.personalBestMark, children: personalBest.mark }), _jsxs(Text, { style: styles.meta, children: [personalBest.status.toUpperCase(), personalBest.verifiedByName ? ` | Verified by ${personalBest.verifiedByName}` : ""] }), personalBest.season ? _jsx(Text, { style: styles.body, children: personalBest.season }) : null, personalBest.sourceNote ? _jsx(Text, { style: styles.body, children: personalBest.sourceNote }) : null] }, personalBest.id)))) : (_jsx(Text, { style: styles.body, children: "No personal bests submitted yet." })) }) })) : null, props.showAthleteSections ? (_jsx(SectionCard, { title: "Submit Personal Best", subtitle: isReleaseVariant ? undefined : "Add a mark with supporting evidence for review.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: props.onChangePersonalBestEventName, placeholder: "Event name", placeholderTextColor: "#64748B", style: styles.input, value: props.personalBestEventName }), _jsx(TextInput, { onChangeText: props.onChangePersonalBestMark, placeholder: "Mark", placeholderTextColor: "#64748B", style: styles.input, value: props.personalBestMark }), _jsx(TextInput, { onChangeText: props.onChangePersonalBestSeason, placeholder: "Season", placeholderTextColor: "#64748B", style: styles.input, value: props.personalBestSeason }), _jsx(TextInput, { onChangeText: props.onChangePersonalBestSourceNote, placeholder: "Evidence or source note", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.personalBestSourceNote, multiline: true }), _jsx(ActionButton, { disabled: props.isPersonalBestSaving, label: props.isPersonalBestSaving ? "Submitting..." : "Submit for Verification", onPress: props.onSubmitPersonalBest })] }) })) : null, props.showAthleteSections ? (_jsx(ProviderStatusCard, { account: props.providerAccount ?? undefined, isSyncing: props.isSyncing, onConnect: props.onConnectStrava, onSync: props.onSyncStrava })) : null, showOperationalPanels ? _jsx(StatusPanel, { title: "Notifications", body: props.notificationSummary }) : null, showOperationalPanels ? _jsx(SettingsCard, { apiBaseUrl: props.apiBaseUrl, activeUserId: props.activeUser?.id ?? null }) : null, showOperationalPanels && props.statusMessage.trim() ? _jsx(StatusPanel, { title: "Status", body: props.statusMessage }) : null, _jsx(ActionButton, { label: "Sign Out", onPress: props.onSignOut, tone: "secondary" })] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 12 },
    choiceRow: { gap: 10 },
    reviewCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        padding: 14
    },
    reviewAthlete: {
        color: "#FDE68A",
        fontSize: 13,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    reviewMark: {
        color: "#F8FAFC",
        fontSize: 18,
        fontWeight: "800"
    },
    inlineActions: {
        gap: 10
    },
    personalBestCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 6,
        padding: 14
    },
    personalBestEvent: {
        color: "#FDE68A",
        fontSize: 13,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    personalBestMark: {
        color: "#F8FAFC",
        fontSize: 22,
        fontWeight: "800"
    },
    meta: {
        color: "#7DD3FC",
        fontSize: 12,
        lineHeight: 18
    },
    body: {
        color: "#CBD5E1",
        fontSize: 14,
        lineHeight: 20
    },
    input: {
        backgroundColor: "#0F172A",
        borderColor: "#334155",
        borderRadius: 12,
        borderWidth: 1,
        color: "#F8FAFC",
        paddingHorizontal: 12,
        paddingVertical: 12
    },
    multilineInput: {
        minHeight: 88,
        textAlignVertical: "top"
    }
});
