import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
function formatLabel(value) {
    return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function formatDeadline(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
function formatNilVerificationLabel(verification) {
    if (!verification) {
        return "No deal partner verification on file";
    }
    return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}
function renderOpportunityStatus(opportunity) {
    if (!opportunity.applicationStatus) {
        return "Not applied";
    }
    return formatLabel(opportunity.applicationStatus);
}
export function DealsScreen(props) {
    const openCount = props.opportunities.filter((opportunity) => opportunity.status === "open").length;
    const isVerifiedPartner = props.nilPartnerVerification?.status === "verified";
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "NIL Deals" }), _jsx(StatusPanel, { title: "Verified Deal Marketplace", body: `Victory Lap currently has ${openCount} open NIL deals for athletes building toward the next level.` }), _jsx(StatusPanel, { title: "Compliance", body: "NIL deals in Victory Lap should follow school, conference, league, and applicable state rules. Offers should not be used as pay-for-play or recruiting inducements, and disclosure may be required before acceptance or payment." }), props.coachModeEnabled ? (_jsx(SectionCard, { title: "Coach Oversight", subtitle: "Coach access is read-only here. You can monitor athlete involvement and flag issues without taking over the deal.", children: _jsx(View, { style: styles.stack, children: props.coachNilOversight.length ? (props.coachNilOversight.map((entry, index) => (_jsxs(View, { style: styles.applicationCard, children: [_jsx(Text, { style: styles.reviewName, children: entry.athleteName }), _jsx(Text, { style: styles.metaLine, children: entry.groupLabels.length ? entry.groupLabels.join(", ") : "No groups" }), _jsxs(Text, { style: styles.reviewTitle, children: [entry.brandName, " | ", entry.opportunityTitle] }), _jsxs(Text, { style: styles.metaLine, children: ["Deal status: ", formatLabel(entry.involvementStatus)] })] }, `${entry.athleteName}-${index}`)))) : (_jsx(Text, { style: styles.body, children: "No athlete NIL activity is visible for this team yet." })) }) })) : null, !props.coachModeEnabled ? (_jsx(SectionCard, { title: "Verified Deal Partner Workspace", subtitle: "Verified partners can post deals, review applicants, continue the conversation in chat, and close out proof and payment.", children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.metaLine, children: formatNilVerificationLabel(props.nilPartnerVerification) }), isVerifiedPartner ? (_jsxs(_Fragment, { children: [_jsx(TextInput, { value: props.organizerBrandName, onChangeText: props.onChangeOrganizerBrandName, placeholder: "Brand or collective", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerCampaignTitle, onChangeText: props.onChangeOrganizerCampaignTitle, placeholder: "Deal title", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealCompensation, onChangeText: props.onChangeOrganizerDealCompensation, placeholder: "Compensation", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealLocationType, onChangeText: props.onChangeOrganizerDealLocationType, placeholder: "Remote, hybrid, in-person, etc.", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealSportFocus, onChangeText: props.onChangeOrganizerDealSportFocus, placeholder: "Sport focus", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealAcceptedRoles, onChangeText: props.onChangeOrganizerDealAcceptedRoles, placeholder: "Accepted roles, comma separated", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealTermsVersion, onChangeText: props.onChangeOrganizerDealTermsVersion, placeholder: "Terms version", placeholderTextColor: "#64748B", style: styles.input }), _jsx(ActionButton, { label: `Disclosure Required: ${props.organizerDealDisclosureRequired ? "Yes" : "No"}`, onPress: props.onToggleOrganizerDealDisclosureRequired, tone: "secondary" }), _jsx(TextInput, { value: props.organizerDealDeadline, onChangeText: props.onChangeOrganizerDealDeadline, placeholder: "Application deadline (ISO format)", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.organizerDealSummary, onChangeText: props.onChangeOrganizerDealSummary, placeholder: "Deal summary", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(TextInput, { value: props.organizerDealDeliverables, onChangeText: props.onChangeOrganizerDealDeliverables, placeholder: "Deliverables", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(TextInput, { value: props.organizerDealComplianceNotes, onChangeText: props.onChangeOrganizerDealComplianceNotes, placeholder: "Disclosure, school approval, or compliance notes", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(ActionButton, { disabled: props.isOrganizerDealSaving, label: props.isOrganizerDealSaving ? "Publishing..." : "Publish Verified Deal", onPress: props.onCreateOrganizerOpportunity })] })) : (_jsx(Text, { style: styles.body, children: "Request deal partner verification from the Profile tab before posting deals or reviewing applicants." }))] }) })) : null, _jsx(SectionCard, { title: "Moderation Note", subtitle: "Optional note that will be attached to the next NIL application report.", children: _jsx(TextInput, { value: props.reportDetails, onChangeText: props.onChangeReportDetails, placeholder: "Why should support review this NIL application or thread?", placeholderTextColor: "#64748B", style: styles.input }) }), isVerifiedPartner && !props.coachModeEnabled ? (_jsx(SectionCard, { title: "Deal Applications", subtitle: "Review athletes, move deals through the lifecycle, and keep the conversation active in chat.", children: _jsx(View, { style: styles.stack, children: props.organizerApplications.length ? (props.organizerApplications.map((application) => (_jsxs(View, { style: styles.applicationCard, children: [_jsx(Text, { style: styles.reviewName, children: application.applicantName }), _jsx(Text, { style: styles.metaLine, children: application.applicantEmail }), _jsxs(Text, { style: styles.reviewTitle, children: [application.brandName, " | ", application.opportunityTitle] }), _jsxs(Text, { style: styles.metaLine, children: ["Status: ", formatLabel(application.status), " | Compliance: ", formatLabel(application.complianceStatus)] }), _jsxs(Text, { style: styles.metaLine, children: ["Payment: ", formatLabel(application.paymentStatus)] }), application.offerTermsVersion ? (_jsxs(Text, { style: styles.metaLine, children: ["Terms: ", application.offerTermsVersion] })) : null, application.statusNotes ? _jsx(Text, { style: styles.body, children: application.statusNotes }) : null, _jsx(Text, { style: styles.body, children: application.pitch }), application.deliverableProofNote ? (_jsxs(View, { style: styles.metaBlock, children: [_jsx(Text, { style: styles.metaLabel, children: "Proof" }), _jsx(Text, { style: styles.metaValue, children: application.deliverableProofNote }), application.deliverableProofFileName ? (_jsx(Text, { style: styles.metaLine, children: application.deliverableProofFileName })) : null] })) : null, _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Open Chat", onPress: () => {
                                            props.onOpenApplicationConversation(application.id);
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: props.reviewingApplicationId === application.id ? "Working..." : "In Review", onPress: () => {
                                            props.onReviewApplication(application.id, "in_review");
                                        } }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Offer", onPress: () => {
                                            props.onReviewApplication(application.id, "offered");
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Delivering", onPress: () => {
                                            props.onReviewApplication(application.id, "delivering");
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Complete", onPress: () => {
                                            props.onReviewApplication(application.id, "completed");
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Paid", onPress: () => {
                                            props.onReviewApplication(application.id, "paid");
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reviewingApplicationId === application.id, label: "Decline", onPress: () => {
                                            props.onReviewApplication(application.id, "declined");
                                        }, tone: "secondary" }), _jsx(ActionButton, { disabled: props.reportingTargetId === application.id, label: props.reportingTargetId === application.id ? "Reporting..." : "Report", onPress: () => {
                                            props.onReportApplication(application.id);
                                        }, tone: "secondary" })] })] }, application.id)))) : (_jsx(Text, { style: styles.body, children: "No athlete applications have arrived for your verified deals yet." })) }) })) : null, props.opportunities.length ? (props.opportunities.map((opportunity) => {
                const pitch = props.dealPitches[opportunity.id] ?? "";
                const proofNote = props.dealProofNotes[opportunity.id] ?? "";
                const isClosed = opportunity.status === "closed";
                const isApplying = props.applyingDealId === opportunity.id;
                const canSubmitProof = ["accepted", "delivering", "proof_submitted", "completed"].includes(opportunity.applicationStatus ?? "");
                return (_jsx(SectionCard, { title: `${opportunity.brandName} | ${opportunity.campaignTitle}`, subtitle: `${opportunity.verifiedOrganization ?? "Verified deal partner"} | ${renderOpportunityStatus(opportunity)}`, children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.body, children: opportunity.summary }), _jsxs(View, { style: styles.metaBlock, children: [_jsx(Text, { style: styles.metaLabel, children: "Compensation" }), _jsx(Text, { style: styles.metaValue, children: opportunity.compensation })] }), _jsxs(View, { style: styles.metaBlock, children: [_jsx(Text, { style: styles.metaLabel, children: "Deliverables" }), _jsx(Text, { style: styles.metaValue, children: opportunity.deliverables })] }), _jsxs(View, { style: styles.inlineMeta, children: [_jsxs(View, { style: styles.inlineMetaCard, children: [_jsx(Text, { style: styles.metaLabel, children: "Focus" }), _jsx(Text, { style: styles.inlineMetaValue, children: opportunity.sportFocus })] }), _jsxs(View, { style: styles.inlineMetaCard, children: [_jsx(Text, { style: styles.metaLabel, children: "Accepted Roles" }), _jsx(Text, { style: styles.inlineMetaValue, children: opportunity.acceptedRoles.length ? opportunity.acceptedRoles.join(", ") : "Open to all" })] })] }), _jsxs(Text, { style: styles.metaLine, children: ["Compliance: ", formatLabel(opportunity.complianceStatus), opportunity.disclosureRequired ? " | Disclosure required" : ""] }), opportunity.termsVersion ? _jsxs(Text, { style: styles.metaLine, children: ["Terms: ", opportunity.termsVersion] }) : null, opportunity.complianceNotes ? _jsx(Text, { style: styles.body, children: opportunity.complianceNotes }) : null, _jsxs(Text, { style: styles.deadline, children: ["Apply by ", formatDeadline(opportunity.applicationDeadline)] }), !isClosed && !props.coachModeEnabled ? (_jsxs(_Fragment, { children: [opportunity.applicationId ? (_jsx(ActionButton, { label: "Open Deal Chat", onPress: () => {
                                            props.onOpenApplicationConversation(opportunity.applicationId);
                                        }, tone: "secondary" })) : null, opportunity.applicationStatus === "offered" && opportunity.applicationId ? (_jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.respondingApplicationId === opportunity.applicationId, label: props.respondingApplicationId === opportunity.applicationId ? "Working..." : "Accept Offer", onPress: () => {
                                                    props.onRespondToApplication(opportunity.applicationId, "accepted");
                                                } }), _jsx(ActionButton, { disabled: props.respondingApplicationId === opportunity.applicationId, label: "Decline Offer", onPress: () => {
                                                    props.onRespondToApplication(opportunity.applicationId, "declined");
                                                }, tone: "secondary" })] })) : null, ["submitted", "in_review"].includes(opportunity.applicationStatus ?? "") && opportunity.applicationId ? (_jsx(ActionButton, { disabled: props.respondingApplicationId === opportunity.applicationId, label: "Withdraw Application", onPress: () => {
                                            props.onRespondToApplication(opportunity.applicationId, "withdrawn");
                                        }, tone: "secondary" })) : null, canSubmitProof && opportunity.applicationId ? (_jsxs(_Fragment, { children: [_jsx(TextInput, { value: proofNote, onChangeText: (value) => {
                                                    props.onChangeDealProofNote(opportunity.id, value);
                                                }, placeholder: "Proof note, recap, or asset summary", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(ActionButton, { disabled: props.proofSubmittingApplicationId === opportunity.applicationId, label: props.proofSubmittingApplicationId === opportunity.applicationId
                                                    ? "Submitting..."
                                                    : opportunity.applicationStatus === "proof_submitted"
                                                        ? "Update Proof"
                                                        : "Submit Proof", onPress: () => {
                                                    props.onSubmitDealProof(opportunity.id, opportunity.applicationId);
                                                } })] })) : null, !opportunity.applicationId ||
                                        ["submitted", "in_review"].includes(opportunity.applicationStatus ?? "") ? (_jsxs(_Fragment, { children: [_jsx(TextInput, { value: pitch, onChangeText: (value) => {
                                                    props.onChangeDealPitch(opportunity.id, value);
                                                }, placeholder: "Why are you a fit for this deal?", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(ActionButton, { disabled: isApplying, label: isApplying
                                                    ? "Submitting..."
                                                    : opportunity.applicationId
                                                        ? "Update Application"
                                                        : "Apply Now", onPress: () => {
                                                    props.onApply(opportunity.id);
                                                } })] })) : null, opportunity.applicationPaymentStatus ? (_jsxs(Text, { style: styles.metaLine, children: ["Payment: ", formatLabel(opportunity.applicationPaymentStatus)] })) : null, opportunity.applicationStatusNotes ? (_jsx(Text, { style: styles.body, children: opportunity.applicationStatusNotes })) : null, opportunity.applicationDeliverableProofNote ? (_jsxs(Text, { style: styles.body, children: ["Latest proof: ", opportunity.applicationDeliverableProofNote] })) : null] })) : props.coachModeEnabled ? (_jsx(StatusPanel, { title: "Coach View", body: "Coach mode can monitor athlete involvement, but deal applications and approvals stay read-only here." })) : (_jsx(StatusPanel, { title: "Closed", body: "This NIL deal is no longer accepting applications, but the lifecycle stays visible for reference." }))] }) }, opportunity.id));
            })) : (_jsx(StatusPanel, { title: "No NIL deals yet", body: "Verified deal partners can publish opportunities once they are approved." }))] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 12 },
    body: {
        color: "#CBD5E1",
        fontSize: 14,
        lineHeight: 20
    },
    metaLine: {
        color: "#7DD3FC",
        fontSize: 12,
        lineHeight: 18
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
    applicationCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        padding: 14
    },
    metaBlock: {
        gap: 4
    },
    metaLabel: {
        color: "#FDE68A",
        fontSize: 12,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    metaValue: {
        color: "#F8FAFC",
        fontSize: 15,
        lineHeight: 22
    },
    inlineMeta: {
        gap: 10
    },
    inlineMetaCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 14,
        borderWidth: 1,
        gap: 4,
        padding: 12
    },
    inlineMetaValue: {
        color: "#E2E8F0",
        fontSize: 14,
        lineHeight: 20
    },
    deadline: {
        color: "#7DD3FC",
        fontSize: 13,
        fontWeight: "700"
    },
    inlineActions: {
        gap: 10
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
        minHeight: 96,
        textAlignVertical: "top"
    }
});
