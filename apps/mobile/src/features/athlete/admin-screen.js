import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
function formatCoachLevel(level) {
    return level === "college" ? "College" : "Pro";
}
function formatAuditAction(action) {
    return action
        .replaceAll("_", " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}
function formatAuditOutcome(outcome) {
    return outcome.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}
const AUDIT_ACTION_FILTERS = [
    { label: "All Actions", value: "all" },
    { label: "Role Changes", value: "admin_role_granted" },
    { label: "Role Removed", value: "admin_role_removed" },
    { label: "Coach Review", value: "coach_verification_reviewed" },
    { label: "NIL Review", value: "nil_partner_verification_reviewed" },
    { label: "Deal Publish", value: "brand_deal_published" },
    { label: "Reports", value: "content_report_reviewed" }
];
const AUDIT_TARGET_FILTERS = [
    { label: "All Targets", value: "all" },
    { label: "Users", value: "user" },
    { label: "Coach", value: "coach_verification" },
    { label: "NIL", value: "nil_partner_verification" },
    { label: "Deals", value: "brand_deal_opportunity" },
    { label: "Reports", value: "content_report" }
];
const AUDIT_ACCESS_FILTERS = [
    { label: "All Access", value: "all" },
    { label: "Account", value: "account" },
    { label: "Key", value: "key" }
];
export function AdminScreen(props) {
    const isUnlocked = props.isAdminAccount || props.adminReviewKeyInput.trim().length > 0;
    const openDealCount = props.brandDealOpportunities.filter((opportunity) => opportunity.status === "open").length;
    const auditActionFilters = props.nilEnabled
        ? AUDIT_ACTION_FILTERS
        : AUDIT_ACTION_FILTERS.filter((filter) => filter.value !== "nil_partner_verification_reviewed" && filter.value !== "brand_deal_published");
    const auditTargetFilters = props.nilEnabled
        ? AUDIT_TARGET_FILTERS
        : AUDIT_TARGET_FILTERS.filter((filter) => filter.value !== "nil_partner_verification" && filter.value !== "brand_deal_opportunity");
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Admin Tools" }), _jsx(StatusPanel, { title: isUnlocked ? "Session unlocked" : "Session locked", body: isUnlocked
                    ? props.nilEnabled
                        ? "Privileged coach review and verified NIL publishing are enabled for this session."
                        : "Privileged coach review, moderation, and platform access are enabled for this session."
                    : props.nilEnabled
                        ? "Use an admin account or enter the admin review key to unlock coach verification review and verified NIL publishing."
                        : "Use an admin account or enter the admin review key to unlock coach verification review and platform operations." }), _jsx(SectionCard, { title: "Session Gate", subtitle: "Admin accounts unlock automatically. The fallback admin key stays only on this device session and is never baked into Expo config.", children: _jsxs(View, { style: styles.stack, children: [props.isAdminAccount ? (_jsx(StatusPanel, { title: "Admin account active", body: "This signed-in account is marked as admin, so review tools and platform data load without a separate session key." })) : (_jsx(TextInput, { value: props.adminReviewKeyInput, onChangeText: props.onChangeAdminReviewKeyInput, placeholder: "Admin review key", placeholderTextColor: "#64748B", secureTextEntry: true, style: styles.input })), _jsx(TextInput, { value: props.adminReviewNotes, onChangeText: props.onChangeAdminReviewNotes, placeholder: "Shared review notes", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] })] }) }), _jsx(SectionCard, { title: "Admin Access", subtitle: "Promote or demote accounts so platform operations do not depend on direct database edits.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { value: props.adminUserSearch, onChangeText: props.onChangeAdminUserSearch, placeholder: "Search by name, email, or city", placeholderTextColor: "#64748B", style: styles.input }), _jsx(ActionButton, { disabled: props.isAdminUsersLoading || !isUnlocked, label: props.isAdminUsersLoading ? "Loading..." : "Load Admin Users", onPress: props.onLoadAdminUsers }), props.adminUsers.length ? (props.adminUsers.map((user) => (_jsxs(View, { style: styles.reviewCard, children: [_jsxs(Text, { style: styles.reviewName, children: [user.displayName, user.id === props.activeUserId ? " | You" : ""] }), _jsx(Text, { style: styles.meta, children: user.email }), _jsx(Text, { style: styles.reviewTitle, children: user.homeCity }), _jsxs(Text, { style: styles.body, children: [user.experienceLevel, " | ", user.isAdmin ? "Admin access enabled" : "Standard account"] }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingAdminUserId === user.id || user.isAdmin, label: props.reviewingAdminUserId === user.id
                                                ? "Working..."
                                                : user.isAdmin
                                                    ? "Already Admin"
                                                    : "Grant Admin", onPress: () => {
                                                props.onSetAdminUserStatus(user.id, true);
                                            } }), _jsx(ActionButton, { disabled: props.reviewingAdminUserId === user.id || !user.isAdmin, label: !user.isAdmin ? "Standard User" : "Remove Admin", onPress: () => {
                                                props.onSetAdminUserStatus(user.id, false);
                                            }, tone: "secondary" })] })] }, user.id)))) : (_jsx(Text, { style: styles.body, children: "No admin users loaded yet." }))] }) }), _jsx(SectionCard, { title: "Program Member Reconciliation", subtitle: "Review likely duplicate roster and results profiles, then keep the correct record.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { value: props.adminProgramMemberSearch, onChangeText: props.onChangeAdminProgramMemberSearch, placeholder: "Search by school or athlete", placeholderTextColor: "#64748B", style: styles.input }), _jsx(ActionButton, { disabled: props.isAdminProgramMembersLoading || !isUnlocked, label: props.isAdminProgramMembersLoading ? "Loading..." : "Load Reconciliation Candidates", onPress: props.onLoadProgramMemberCandidates }), props.programMemberCandidates.length ? (props.programMemberCandidates.map((candidate) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewName, children: candidate.schoolName }), _jsxs(Text, { style: styles.meta, children: [candidate.division.replaceAll("_", " ").toUpperCase(), " | ", candidate.state] }), _jsx(Text, { style: styles.reviewTitle, children: candidate.matchReason }), _jsxs(View, { style: styles.compareGrid, children: [_jsxs(View, { style: styles.compareColumn, children: [_jsx(Text, { style: styles.compareHeading, children: "Keep Left" }), _jsx(Text, { style: styles.reviewName, children: candidate.leftMember.displayName }), _jsx(Text, { style: styles.meta, children: [candidate.leftMember.classYear, candidate.leftMember.hometown].filter(Boolean).join(" | ") || "No class year or hometown" }), _jsx(Text, { style: styles.body, children: candidate.leftMember.eventFocus }), _jsx(Text, { style: styles.body, children: candidate.leftMember.objectiveSummary }), _jsxs(Text, { style: styles.meta, children: ["Sources: ", candidate.leftMember.sourceTypes.join(", ") || "none"] }), _jsxs(Text, { style: styles.meta, children: ["Aliases: ", candidate.leftMember.nameAliases.join(" | ")] }), candidate.leftMember.marksPreview.map((mark) => (_jsxs(Text, { style: styles.meta, children: [mark.eventName, ": ", mark.mark, " ", mark.sourceType ? `(${mark.sourceType})` : ""] }, `${candidate.leftMember.id}-${mark.eventName}-${mark.sourceType ?? "unknown"}`))), _jsx(ActionButton, { disabled: props.mergingProgramMemberCandidateId === candidate.id, label: props.mergingProgramMemberCandidateId === candidate.id ? "Working..." : "Keep Left", onPress: () => {
                                                        props.onMergeProgramMembers(candidate.leftMember.id, candidate.rightMember.id, candidate.id);
                                                    } })] }), _jsxs(View, { style: styles.compareColumn, children: [_jsx(Text, { style: styles.compareHeading, children: "Keep Right" }), _jsx(Text, { style: styles.reviewName, children: candidate.rightMember.displayName }), _jsx(Text, { style: styles.meta, children: [candidate.rightMember.classYear, candidate.rightMember.hometown].filter(Boolean).join(" | ") || "No class year or hometown" }), _jsx(Text, { style: styles.body, children: candidate.rightMember.eventFocus }), _jsx(Text, { style: styles.body, children: candidate.rightMember.objectiveSummary }), _jsxs(Text, { style: styles.meta, children: ["Sources: ", candidate.rightMember.sourceTypes.join(", ") || "none"] }), _jsxs(Text, { style: styles.meta, children: ["Aliases: ", candidate.rightMember.nameAliases.join(" | ")] }), candidate.rightMember.marksPreview.map((mark) => (_jsxs(Text, { style: styles.meta, children: [mark.eventName, ": ", mark.mark, " ", mark.sourceType ? `(${mark.sourceType})` : ""] }, `${candidate.rightMember.id}-${mark.eventName}-${mark.sourceType ?? "unknown"}`))), _jsx(ActionButton, { disabled: props.mergingProgramMemberCandidateId === candidate.id, label: props.mergingProgramMemberCandidateId === candidate.id ? "Working..." : "Keep Right", onPress: () => {
                                                        props.onMergeProgramMembers(candidate.rightMember.id, candidate.leftMember.id, candidate.id);
                                                    }, tone: "secondary" })] })] })] }, candidate.id)))) : (_jsx(Text, { style: styles.body, children: "No reconciliation candidates loaded." }))] }) }), _jsx(SectionCard, { title: "Admin Activity", subtitle: props.nilEnabled
                    ? "Recent privileged actions across access control, verification review, NIL publishing, and moderation."
                    : "Recent privileged actions across access control, verification review, and moderation.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { value: props.adminAuditSearch, onChangeText: props.onChangeAdminAuditSearch, placeholder: "Filter by actor, target, or notes", placeholderTextColor: "#64748B", style: styles.input }), _jsx(View, { style: styles.filterWrap, children: auditActionFilters.map((filter) => (_jsx(View, { style: styles.filterButton, children: _jsx(ActionButton, { label: filter.label, onPress: () => {
                                        props.onChangeAdminAuditActionFilter(filter.value);
                                    }, tone: props.adminAuditActionFilter === filter.value ? "primary" : "secondary" }) }, filter.value))) }), _jsx(View, { style: styles.filterWrap, children: auditTargetFilters.map((filter) => (_jsx(View, { style: styles.filterButton, children: _jsx(ActionButton, { label: filter.label, onPress: () => {
                                        props.onChangeAdminAuditTargetTypeFilter(filter.value);
                                    }, tone: props.adminAuditTargetTypeFilter === filter.value ? "primary" : "secondary" }) }, filter.value))) }), _jsx(View, { style: styles.filterWrap, children: AUDIT_ACCESS_FILTERS.map((filter) => (_jsx(View, { style: styles.filterButton, children: _jsx(ActionButton, { label: filter.label, onPress: () => {
                                        props.onChangeAdminAuditAccessModeFilter(filter.value);
                                    }, tone: props.adminAuditAccessModeFilter === filter.value ? "primary" : "secondary" }) }, filter.value))) }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: !isUnlocked, label: "Load Activity", onPress: props.onLoadAdminAuditEntries }), _jsx(ActionButton, { disabled: !isUnlocked || props.isAdminAuditExporting, label: props.isAdminAuditExporting ? "Exporting..." : "Export CSV", onPress: props.onExportAdminAuditEntries, tone: "secondary" })] }), props.adminAuditEntries.length ? (props.adminAuditEntries.map((entry) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewName, children: formatAuditAction(entry.action) }), _jsx(Text, { style: styles.reviewTitle, children: entry.targetLabel }), _jsxs(Text, { style: styles.meta, children: [entry.actorLabel, " | ", new Date(entry.createdAt).toLocaleString()] }), _jsxs(Text, { style: styles.body, children: ["Target: ", entry.targetType.replaceAll("_", " "), " | Outcome: ", formatAuditOutcome(entry.outcome), " | Access: ", entry.accessMode] }), entry.details ? _jsx(Text, { style: styles.body, children: entry.details }) : null] }, entry.id)))) : (_jsx(Text, { style: styles.body, children: "No admin activity has been recorded yet." }))] }) }), _jsx(SectionCard, { title: "Coach Verification Queue", subtitle: "Approve or reject pending college and pro coach verification requests.", children: _jsxs(View, { style: styles.stack, children: [_jsx(ActionButton, { disabled: props.isAdminReviewLoading || !isUnlocked, label: props.isAdminReviewLoading ? "Loading..." : "Load Pending Coach Requests", onPress: props.onLoadPendingCoachVerifications }), props.pendingCoachVerifications.length ? (props.pendingCoachVerifications.map((review) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewName, children: review.displayName }), _jsx(Text, { style: styles.meta, children: review.email }), _jsxs(Text, { style: styles.reviewTitle, children: [review.title, " | ", review.organizationName] }), _jsxs(Text, { style: styles.body, children: ["Level: ", formatCoachLevel(review.level)] }), review.notes ? _jsx(Text, { style: styles.body, children: review.notes }) : null, _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingCoachUserId === review.userId, label: props.reviewingCoachUserId === review.userId ? "Working..." : "Approve", onPress: () => {
                                                props.onReviewCoachVerification(review.userId, "verified");
                                            } }), _jsx(ActionButton, { disabled: props.reviewingCoachUserId === review.userId, label: "Reject", onPress: () => {
                                                props.onReviewCoachVerification(review.userId, "rejected");
                                            }, tone: "secondary" })] })] }, review.userId)))) : (_jsx(Text, { style: styles.body, children: "No queue loaded yet, or there are no pending coach requests." }))] }) }), props.nilEnabled ? (_jsxs(_Fragment, { children: [_jsx(SectionCard, { title: "Deal Partner Queue", subtitle: "Approve or reject brand, collective, and partner accounts that want to publish NIL deals.", children: _jsxs(View, { style: styles.stack, children: [_jsx(ActionButton, { disabled: props.isAdminReviewLoading || !isUnlocked, label: props.isAdminReviewLoading ? "Loading..." : "Load Pending NIL Requests", onPress: props.onLoadPendingNilPartnerVerifications, tone: "secondary" }), props.pendingNilPartnerVerifications.length ? (props.pendingNilPartnerVerifications.map((review) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewName, children: review.displayName }), _jsx(Text, { style: styles.meta, children: review.email }), _jsxs(Text, { style: styles.reviewTitle, children: [review.title, " | ", review.organizationName] }), review.website ? _jsx(Text, { style: styles.meta, children: review.website }) : null, review.notes ? _jsx(Text, { style: styles.body, children: review.notes }) : null, _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingNilPartnerUserId === review.userId, label: props.reviewingNilPartnerUserId === review.userId ? "Working..." : "Approve", onPress: () => {
                                                        props.onReviewNilPartnerVerification(review.userId, "verified");
                                                    } }), _jsx(ActionButton, { disabled: props.reviewingNilPartnerUserId === review.userId, label: "Reject", onPress: () => {
                                                        props.onReviewNilPartnerVerification(review.userId, "rejected");
                                                    }, tone: "secondary" })] })] }, review.userId)))) : (_jsx(Text, { style: styles.body, children: "No queue loaded yet, or there are no pending deal partner requests." }))] }) }), _jsx(SectionCard, { title: "Verified NIL Publishing", subtitle: `There are currently ${openDealCount} open NIL opportunities live in Victory Lap.`, children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { value: props.adminBrandName, onChangeText: props.onChangeAdminBrandName, placeholder: "Brand name", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminCampaignTitle, onChangeText: props.onChangeAdminCampaignTitle, placeholder: "Campaign title", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminVerifiedOrganization, onChangeText: props.onChangeAdminVerifiedOrganization, placeholder: "Verified organization label", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminDealCompensation, onChangeText: props.onChangeAdminDealCompensation, placeholder: "Compensation", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminDealLocationType, onChangeText: props.onChangeAdminDealLocationType, placeholder: "Location type", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminDealSportFocus, onChangeText: props.onChangeAdminDealSportFocus, placeholder: "Sport focus", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminDealDeadline, onChangeText: props.onChangeAdminDealDeadline, placeholder: "Application deadline (ISO format)", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.adminDealSummary, onChangeText: props.onChangeAdminDealSummary, placeholder: "Campaign summary", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(TextInput, { value: props.adminDealDeliverables, onChangeText: props.onChangeAdminDealDeliverables, placeholder: "Deliverables", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(ActionButton, { disabled: props.isAdminDealSaving || !isUnlocked, label: props.isAdminDealSaving ? "Publishing..." : "Publish Verified Deal", onPress: props.onCreateBrandDealOpportunity })] }) })] })) : null, _jsx(SectionCard, { title: "Moderation Reports", subtitle: props.nilEnabled
                    ? "Review reports from chats, social posts, and NIL applications."
                    : "Review reports from chats and social posts.", children: _jsxs(View, { style: styles.stack, children: [_jsx(ActionButton, { disabled: props.isAdminReviewLoading || !isUnlocked, label: props.isAdminReviewLoading ? "Loading..." : "Load Moderation Reports", onPress: props.onLoadContentReports, tone: "secondary" }), props.contentReports.length ? (props.contentReports.map((report) => (_jsxs(View, { style: styles.reviewCard, children: [_jsx(Text, { style: styles.reviewName, children: report.reporterName }), _jsx(Text, { style: styles.meta, children: report.targetType.replaceAll("_", " ").toUpperCase() }), _jsx(Text, { style: styles.reviewTitle, children: report.targetSummary }), _jsxs(Text, { style: styles.body, children: ["Reason: ", report.reason] }), report.details ? _jsx(Text, { style: styles.body, children: report.details }) : null, _jsxs(Text, { style: styles.meta, children: ["Status: ", report.status.toUpperCase()] }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingReportId === report.id, label: props.reviewingReportId === report.id ? "Working..." : "Review", onPress: () => {
                                                props.onReviewContentReport(report.id, "reviewed");
                                            } }), _jsx(ActionButton, { disabled: props.reviewingReportId === report.id, label: "Action", onPress: () => {
                                                props.onReviewContentReport(report.id, "actioned");
                                            }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingReportId === report.id, label: "Dismiss", onPress: () => {
                                                props.onReviewContentReport(report.id, "dismissed");
                                            }, tone: "secondary" })] })] }, report.id)))) : (_jsx(Text, { style: styles.body, children: "No moderation reports loaded yet." }))] }) })] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 12 },
    inlineActions: { gap: 10 },
    filterWrap: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10
    },
    compareGrid: {
        flexDirection: "row",
        gap: 12
    },
    compareColumn: {
        flex: 1,
        gap: 6,
        backgroundColor: "#020617",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        padding: 12
    },
    compareHeading: {
        color: "#94A3B8",
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 0.4,
        textTransform: "uppercase"
    },
    filterButton: {
        minWidth: 112,
        flexGrow: 1
    },
    reviewCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        padding: 14
    },
    reviewName: {
        color: "#FDE68A",
        fontSize: 13,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    reviewTitle: {
        color: "#F8FAFC",
        fontSize: 18,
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
