import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
function getSortableLastName(displayName) {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1].toLowerCase() : displayName.trim().toLowerCase();
}
function compareMembersByLastName(left, right) {
    const lastNameComparison = getSortableLastName(left.displayName).localeCompare(getSortableLastName(right.displayName));
    if (lastNameComparison !== 0) {
        return lastNameComparison;
    }
    return left.displayName.localeCompare(right.displayName);
}
function normalizeEventName(value) {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
}
function parseRunningMark(mark) {
    const normalized = mark.trim().replace(/"/g, "").replace(/'/g, ":");
    if (!normalized || /m\b|meters?\b|feet?\b|ft\b|inches?\b|in\b/i.test(normalized)) {
        return null;
    }
    if (normalized.includes(":")) {
        const parts = normalized.split(":").map((segment) => Number.parseFloat(segment));
        if (parts.some((value) => Number.isNaN(value))) {
            return null;
        }
        return parts.reduce((total, value) => total * 60 + value, 0);
    }
    const value = Number.parseFloat(normalized);
    return Number.isNaN(value) ? null : value;
}
function getFitComparisons(program, personalBests) {
    return personalBests
        .map((personalBest) => {
        const normalizedEvent = normalizeEventName(personalBest.eventName);
        const standardTarget = program.standards.find((standard) => normalizeEventName(standard.eventName) === normalizedEvent);
        const bandTarget = program.estimatedBands.find((band) => normalizeEventName(band.eventName) === normalizedEvent);
        const targetMark = standardTarget?.mark ?? bandTarget?.medianMark ?? bandTarget?.topMark;
        if (!targetMark) {
            return null;
        }
        const athleteSeconds = parseRunningMark(personalBest.mark);
        const targetSeconds = parseRunningMark(targetMark);
        if (athleteSeconds === null || targetSeconds === null) {
            return null;
        }
        const deltaRatio = (athleteSeconds - targetSeconds) / targetSeconds;
        let label = "Developing";
        if (deltaRatio <= 0.015) {
            label = "On Pace";
        }
        else if (deltaRatio <= 0.05) {
            label = "Close";
        }
        return {
            eventName: personalBest.eventName,
            athleteMark: personalBest.mark,
            targetMark,
            label
        };
    })
        .filter((comparison) => Boolean(comparison))
        .slice(0, 4);
}
export function RecruitingProgramCard({ program, personalBests, isCompareSelected, isReviewSubmitting, isClaimingProgram, canClaimProgram, claimingMemberId, savingMemberId, onToggleBookmark, onToggleCompare, onEditProgram, onClaimProgram, onSubmitReview, onClaimMember, onSaveMemberProfile, onStartConversation, onReportReview }) {
    const [activeTab, setActiveTab] = useState("overview");
    const [reviewBody, setReviewBody] = useState("");
    const [reviewRating, setReviewRating] = useState(4);
    const [reviewAnonymous, setReviewAnonymous] = useState(true);
    const [introDraft, setIntroDraft] = useState("");
    const [selectedMemberId, setSelectedMemberId] = useState(null);
    const [memberDrafts, setMemberDrafts] = useState({});
    const currentMembers = useMemo(() => program.members.filter((member) => member.isCurrentMember).sort(compareMembersByLastName), [program.members]);
    const selectedMember = useMemo(() => currentMembers.find((member) => member.id === selectedMemberId) ?? null, [currentMembers, selectedMemberId]);
    const fitComparisons = useMemo(() => getFitComparisons(program, personalBests), [personalBests, program]);
    const coachContacts = useMemo(() => (program.contacts.coaches?.length
        ? program.contacts.coaches.map((coach, index) => ({
            id: `${coach.name}-${index}`,
            label: coach.name,
            title: coach.title,
            detail: coach.email ?? coach.phone
        }))
        : [
            {
                id: "head-coach",
                label: program.contacts.coachName ?? "Coaching staff",
                title: undefined,
                detail: program.contacts.coachEmail
            }
        ]).filter((coach) => coach.label || coach.detail), [program.contacts.coachEmail, program.contacts.coachName, program.contacts.coaches]);
    async function handleComposeEmail(email, label) {
        const body = introDraft.trim()
            ? introDraft.trim()
            : `Hi ${label},\n\nI’m interested in learning more about ${program.schoolName} and how I might fit your program.\n\nThanks,\n`;
        const subject = `Victory Lap intro request | ${program.schoolName}`;
        await Linking.openURL(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    }
    return (_jsxs(View, { style: styles.card, children: [_jsxs(View, { style: styles.headerRow, children: [_jsxs(View, { style: styles.headerCopy, children: [_jsx(Text, { style: styles.school, children: program.schoolName }), _jsxs(Text, { style: styles.meta, children: [program.level.toUpperCase(), " | ", program.division.replaceAll("_", " ").toUpperCase(), " | ", program.city, ", ", program.state] }), _jsxs(Text, { style: styles.verification, children: [program.compareMetrics.sourceLabel, program.compareMetrics.entryBandStatus === "verified"
                                        ? " | Verified entry bands"
                                        : program.compareMetrics.entryBandStatus === "estimated"
                                            ? " | Estimated entry bands"
                                            : " | Entry bands pending", program.providedByCoachName ? ` | ${program.providedByCoachName}` : "", program.providedByOrganization ? ` | ${program.providedByOrganization}` : ""] })] }), _jsxs(View, { style: styles.headerActions, children: [_jsx(ActionButton, { label: program.isBookmarked ? "Saved" : "Save", onPress: onToggleBookmark, tone: program.isBookmarked ? "secondary" : "primary" }), _jsx(ActionButton, { label: isCompareSelected ? "Comparing" : "Compare", onPress: onToggleCompare, tone: "secondary" }), canClaimProgram ? (_jsx(ActionButton, { label: isClaimingProgram ? "Claiming..." : "Claim Team", onPress: onClaimProgram, tone: "secondary", disabled: isClaimingProgram })) : null, program.editableByCoach ? _jsx(ActionButton, { label: "Edit", onPress: onEditProgram, tone: "secondary" }) : null] })] }), _jsx(Text, { style: styles.body, children: program.crossCountryFocus }), _jsx(Text, { style: styles.body, children: program.cultureNote }), _jsxs(Text, { style: styles.body, children: [program.compareMetrics.sourceLabel, program.compareMetrics.freshmanEntryBand ? ` | Entry band ${program.compareMetrics.freshmanEntryBand}` : ""] }), _jsxs(Text, { style: styles.body, children: ["Completeness ", program.compareMetrics.completenessScore, "/100 | ", program.compareMetrics.completenessTier, program.compareMetrics.missingSignals.length
                        ? ` | Missing ${program.compareMetrics.missingSignals.slice(0, 3).join(", ").replaceAll("_", " ")}`
                        : ""] }), _jsx(View, { style: styles.tabRow, children: [
                    { id: "overview", label: "Overview" },
                    { id: "roster", label: "Roster" },
                    { id: "standards", label: "Standards" },
                    { id: "reviews", label: "Reviews" }
                ].map((tab) => (_jsx(Pressable, { onPress: () => setActiveTab(tab.id), style: [styles.tabChip, activeTab === tab.id ? styles.tabChipActive : null], children: _jsx(Text, { style: [styles.tabChipLabel, activeTab === tab.id ? styles.tabChipLabelActive : null], children: tab.label }) }, tab.id))) }), activeTab === "overview" ? (_jsxs(_Fragment, { children: [_jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Your Fit" }), fitComparisons.length ? (_jsx(View, { style: styles.fitList, children: fitComparisons.map((comparison) => (_jsxs(View, { style: styles.fitCard, children: [_jsxs(View, { style: styles.fitHeader, children: [_jsx(Text, { style: styles.fitEvent, children: comparison.eventName }), _jsx(View, { style: [
                                                        styles.fitBadge,
                                                        comparison.label === "On Pace"
                                                            ? styles.fitBadgeStrong
                                                            : comparison.label === "Close"
                                                                ? styles.fitBadgeClose
                                                                : styles.fitBadgeDeveloping
                                                    ], children: _jsx(Text, { style: styles.fitBadgeLabel, children: comparison.label }) })] }), _jsxs(Text, { style: styles.sectionText, children: ["You: ", comparison.athleteMark] }), _jsxs(Text, { style: styles.sectionText, children: ["Program target: ", comparison.targetMark] })] }, `${program.id}-${comparison.eventName}`))) })) : (_jsx(Text, { style: styles.sectionText, children: "Add verified personal bests for matching events to see how your marks line up here." }))] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Reach Out" }), _jsx(TextInput, { placeholder: "Write a quick intro note for coaches or contacts", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: introDraft, multiline: true, onChangeText: setIntroDraft }), _jsxs(View, { style: styles.inlineActions, children: [coachContacts
                                        .filter((coach) => coach.detail?.includes("@"))
                                        .map((coach) => (_jsx(ActionButton, { label: `Email ${coach.title ? coach.title : coach.label}`, onPress: () => {
                                            void handleComposeEmail(coach.detail, coach.label);
                                        }, tone: "secondary" }, coach.id))), program.contacts.admissionsEmail ? (_jsx(ActionButton, { label: "Email Admissions", onPress: () => {
                                            void handleComposeEmail(program.contacts.admissionsEmail, "Admissions");
                                        }, tone: "secondary" })) : null] })] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Contacts" }), program.contacts.website ? _jsxs(Text, { style: styles.sectionText, children: ["Website: ", program.contacts.website] }) : null, program.contacts.admissionsEmail ? (_jsxs(Text, { style: styles.sectionText, children: ["Admissions: ", program.contacts.admissionsEmail] })) : null] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Coaches" }), coachContacts.length ? (coachContacts.map((coach) => (_jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachName, children: coach.label }), coach.title ? _jsx(Text, { style: styles.coachTitle, children: coach.title }) : null, coach.detail ? _jsx(Text, { style: styles.sectionText, children: coach.detail }) : null] }, coach.id)))) : (_jsx(Text, { style: styles.sectionText, children: "No coach contact listed yet." }))] })] })) : null, activeTab === "standards" ? (_jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Standards" }), _jsx(Text, { style: styles.sectionText, children: program.standards.length
                            ? program.standards.map((standard) => `${standard.eventName} ${standard.mark}`).join(" | ")
                            : "No coach-supplied standards listed yet." }), program.estimatedBands.length ? (_jsx(View, { style: styles.bandList, children: program.estimatedBands.map((band) => (_jsxs(Text, { style: styles.estimatedText, children: [band.eventName, ": ", band.topMark, " to ", band.floorMark, " | median ", band.medianMark, " | ", band.sampleSize, " marks", band.sourceEvents.length ? ` | ${band.sourceEvents.join(", ")}` : ""] }, `${program.id}-${band.eventName}`))) })) : null] })) : null, activeTab === "roster" ? (_jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Current team" }), selectedMember ? (_jsxs(View, { style: styles.memberDetailCard, children: [_jsxs(View, { style: styles.memberDetailHeader, children: [_jsx(ActionButton, { label: "Back to Team", onPress: () => setSelectedMemberId(null), tone: "secondary" }), _jsxs(View, { style: styles.memberDetailCopy, children: [_jsx(Text, { style: styles.memberName, children: selectedMember.displayName }), _jsx(Text, { style: styles.memberMeta, children: [selectedMember.classYear, selectedMember.hometown, selectedMember.eventFocus].filter(Boolean).join(" | ") })] })] }), _jsx(Text, { style: styles.sectionText, children: selectedMember.objectiveSummary }), _jsxs(View, { style: styles.memberFactGrid, children: [_jsxs(View, { style: styles.memberFactCard, children: [_jsx(Text, { style: styles.memberFactLabel, children: "Year" }), _jsx(Text, { style: styles.memberFactValue, children: selectedMember.classYear ?? "Current roster" })] }), _jsxs(View, { style: styles.memberFactCard, children: [_jsx(Text, { style: styles.memberFactLabel, children: "Event Group" }), _jsx(Text, { style: styles.memberFactValue, children: selectedMember.eventFocus || "Unspecified" })] })] }), _jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Verified marks" }), selectedMember.marks.length ? (_jsx(View, { style: styles.markChipRow, children: selectedMember.marks.map((mark) => (_jsx(View, { style: styles.markChip, children: _jsx(Text, { style: styles.markChipLabel, children: `${mark.eventName} ${mark.mark}` }) }, mark.id))) })) : (_jsx(Text, { style: styles.sectionText, children: "No marks listed yet." }))] }), selectedMember.favoriteMovie || selectedMember.favoriteAthlete || selectedMember.personalNote ? (_jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Off the track" }), selectedMember.favoriteMovie ? (_jsxs(Text, { style: styles.sectionText, children: ["Favorite movie: ", selectedMember.favoriteMovie] })) : null, selectedMember.favoriteAthlete ? (_jsxs(Text, { style: styles.sectionText, children: ["Favorite athlete: ", selectedMember.favoriteAthlete] })) : null, selectedMember.personalNote ? _jsx(Text, { style: styles.sectionText, children: selectedMember.personalNote }) : null] })) : null, _jsxs(View, { style: styles.inlineActions, children: [selectedMember.claimStatus === "unclaimed" ? (_jsx(ActionButton, { label: claimingMemberId === selectedMember.id ? "Claiming..." : "Claim profile", onPress: () => onClaimMember(selectedMember.id), disabled: claimingMemberId === selectedMember.id, tone: "secondary" })) : null, selectedMember.claimStatus === "claimed" && selectedMember.claimedByUserId ? (_jsx(ActionButton, { label: "Message athlete", onPress: () => onStartConversation(selectedMember.claimedByUserId, selectedMember.displayName), tone: "secondary" })) : null] }), selectedMember.claimStatus === "claimed_by_you" ? (_jsx(View, { style: styles.memberEditor, children: (() => {
                                    const memberDraft = memberDrafts[selectedMember.id] ?? {
                                        favoriteMovie: selectedMember.favoriteMovie ?? "",
                                        favoriteAthlete: selectedMember.favoriteAthlete ?? "",
                                        personalNote: selectedMember.personalNote ?? ""
                                    };
                                    return (_jsxs(_Fragment, { children: [_jsx(TextInput, { placeholder: "Favorite movie", placeholderTextColor: "#64748B", style: styles.input, value: memberDraft.favoriteMovie, onChangeText: (value) => setMemberDrafts((current) => ({
                                                    ...current,
                                                    [selectedMember.id]: { ...memberDraft, favoriteMovie: value }
                                                })) }), _jsx(TextInput, { placeholder: "Favorite athlete", placeholderTextColor: "#64748B", style: styles.input, value: memberDraft.favoriteAthlete, onChangeText: (value) => setMemberDrafts((current) => ({
                                                    ...current,
                                                    [selectedMember.id]: { ...memberDraft, favoriteAthlete: value }
                                                })) }), _jsx(TextInput, { placeholder: "Personal note", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: memberDraft.personalNote, multiline: true, onChangeText: (value) => setMemberDrafts((current) => ({
                                                    ...current,
                                                    [selectedMember.id]: { ...memberDraft, personalNote: value }
                                                })) }), _jsx(ActionButton, { label: savingMemberId === selectedMember.id ? "Saving..." : "Save profile", onPress: () => onSaveMemberProfile(selectedMember.id, memberDraft), disabled: savingMemberId === selectedMember.id })] }));
                                })() })) : null] })) : currentMembers.length ? (currentMembers.map((member) => {
                        const memberDraft = memberDrafts[member.id] ?? {
                            favoriteMovie: member.favoriteMovie ?? "",
                            favoriteAthlete: member.favoriteAthlete ?? "",
                            personalNote: member.personalNote ?? ""
                        };
                        const primaryMark = member.marks[0];
                        return (_jsxs(Pressable, { onPress: () => setSelectedMemberId(member.id), style: styles.memberCard, children: [_jsxs(View, { style: styles.memberHeader, children: [_jsxs(View, { style: styles.memberCopy, children: [_jsx(Text, { style: styles.memberName, children: member.displayName }), _jsx(Text, { style: styles.memberMeta, children: [member.classYear, member.hometown, member.eventFocus].filter(Boolean).join(" | ") }), _jsx(Text, { numberOfLines: 2, style: styles.sectionText, children: member.objectiveSummary }), primaryMark ? _jsx(Text, { style: styles.sectionText, children: `${primaryMark.eventName} ${primaryMark.mark}` }) : null] }), _jsxs(View, { style: styles.memberActions, children: [_jsx(ActionButton, { label: "Open", onPress: () => setSelectedMemberId(member.id), tone: "secondary" }), member.claimStatus === "unclaimed" ? (_jsx(ActionButton, { label: claimingMemberId === member.id ? "Claiming..." : "Claim", onPress: () => onClaimMember(member.id), disabled: claimingMemberId === member.id, tone: "secondary" })) : null, member.claimStatus === "claimed" && member.claimedByUserId ? (_jsx(ActionButton, { label: "Message", onPress: () => onStartConversation(member.claimedByUserId, member.displayName), tone: "secondary" })) : null] })] }), member.claimStatus === "claimed_by_you" ? (_jsxs(View, { style: styles.memberEditor, children: [_jsx(TextInput, { placeholder: "Favorite movie", placeholderTextColor: "#64748B", style: styles.input, value: memberDraft.favoriteMovie, onChangeText: (value) => setMemberDrafts((current) => ({
                                                ...current,
                                                [member.id]: { ...memberDraft, favoriteMovie: value }
                                            })) }), _jsx(TextInput, { placeholder: "Favorite athlete", placeholderTextColor: "#64748B", style: styles.input, value: memberDraft.favoriteAthlete, onChangeText: (value) => setMemberDrafts((current) => ({
                                                ...current,
                                                [member.id]: { ...memberDraft, favoriteAthlete: value }
                                            })) }), _jsx(TextInput, { placeholder: "Personal note", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: memberDraft.personalNote, multiline: true, onChangeText: (value) => setMemberDrafts((current) => ({
                                                ...current,
                                                [member.id]: { ...memberDraft, personalNote: value }
                                            })) }), _jsx(ActionButton, { label: savingMemberId === member.id ? "Saving..." : "Save profile", onPress: () => onSaveMemberProfile(member.id, memberDraft), disabled: savingMemberId === member.id })] })) : member.claimStatus === "claimed" ? (_jsxs(Text, { style: styles.claimedText, children: ["Claimed by ", member.claimedByName ?? "an athlete on Victory Lap", "."] })) : (_jsx(Text, { style: styles.claimedText, children: "Unclaimed roster profile." }))] }, member.id));
                    })) : (_jsx(Text, { style: styles.sectionText, children: "No roster data listed yet." }))] })) : null, activeTab === "reviews" ? (_jsxs(View, { style: styles.section, children: [_jsx(Text, { style: styles.sectionTitle, children: "Athlete reviews" }), program.reviews.length ? (program.reviews.map((review) => (_jsxs(View, { style: styles.reviewCard, children: [_jsxs(View, { style: styles.reviewHeader, children: [_jsxs(Text, { style: styles.reviewLabel, children: [`Rating ${review.rating}/5`, " ", review.authorLabel, review.verifiedClaim ? " | Verified roster claim" : ""] }), !review.isAuthoredByCurrentUser ? (_jsx(Pressable, { onPress: () => onReportReview(review.id), children: _jsx(Text, { style: styles.reportLink, children: "Report" }) })) : null] }), _jsx(Text, { style: styles.sectionText, children: review.body })] }, review.id)))) : (_jsx(Text, { style: styles.sectionText, children: "No reviews yet." })), _jsxs(View, { style: styles.reviewComposer, children: [_jsx(Text, { style: styles.sectionTitle, children: "Add review" }), _jsxs(View, { style: styles.ratingRow, children: [[1, 2, 3, 4, 5].map((rating) => (_jsx(Pressable, { onPress: () => setReviewRating(rating), style: [styles.ratingChip, reviewRating === rating ? styles.ratingChipActive : null], children: _jsx(Text, { style: styles.ratingChipLabel, children: rating }) }, rating))), _jsx(Pressable, { onPress: () => setReviewAnonymous((current) => !current), style: [styles.ratingChip, reviewAnonymous ? styles.ratingChipActive : null], children: _jsx(Text, { style: styles.ratingChipLabel, children: reviewAnonymous ? "Anonymous" : "Named" }) })] }), _jsx(TextInput, { placeholder: "What should another athlete know about this program?", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: reviewBody, multiline: true, onChangeText: setReviewBody }), _jsx(ActionButton, { label: isReviewSubmitting ? "Posting..." : "Post review", onPress: () => {
                                    onSubmitReview({
                                        rating: reviewRating,
                                        body: reviewBody.trim(),
                                        anonymous: reviewAnonymous
                                    });
                                    setReviewBody("");
                                }, disabled: isReviewSubmitting || !reviewBody.trim() })] })] })) : null] }));
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: "#111827",
        borderColor: "#1F2937",
        borderRadius: 18,
        borderWidth: 1,
        gap: 14,
        padding: 16
    },
    headerRow: {
        flexDirection: "row",
        gap: 12,
        justifyContent: "space-between"
    },
    headerCopy: {
        flex: 1,
        gap: 4
    },
    headerActions: {
        gap: 8,
        width: 104
    },
    school: {
        color: "#F8FAFC",
        fontSize: 17,
        fontWeight: "800"
    },
    meta: {
        color: "#7DD3FC",
        fontSize: 12
    },
    verification: {
        color: "#FDE68A",
        fontSize: 12,
        lineHeight: 18
    },
    body: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 19
    },
    tabRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    tabChip: {
        backgroundColor: "#0F172A",
        borderColor: "#334155",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 12,
        paddingVertical: 8
    },
    tabChipActive: {
        backgroundColor: "#1D4ED8",
        borderColor: "#1D4ED8"
    },
    tabChipLabel: {
        color: "#CBD5E1",
        fontSize: 12,
        fontWeight: "700"
    },
    tabChipLabelActive: {
        color: "#F8FAFC"
    },
    fitList: {
        gap: 10
    },
    fitCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        gap: 6,
        padding: 12
    },
    fitHeader: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between"
    },
    fitEvent: {
        color: "#F8FAFC",
        fontSize: 13,
        fontWeight: "700"
    },
    fitBadge: {
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5
    },
    fitBadgeStrong: {
        backgroundColor: "#14532D"
    },
    fitBadgeClose: {
        backgroundColor: "#1D4ED8"
    },
    fitBadgeDeveloping: {
        backgroundColor: "#7C2D12"
    },
    fitBadgeLabel: {
        color: "#F8FAFC",
        fontSize: 11,
        fontWeight: "800"
    },
    section: {
        gap: 8
    },
    sectionTitle: {
        color: "#F8FAFC",
        fontSize: 14,
        fontWeight: "700"
    },
    sectionText: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 18
    },
    estimatedText: {
        color: "#93C5FD",
        fontSize: 12,
        lineHeight: 18
    },
    bandList: {
        gap: 4
    },
    inlineActions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    coachCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        gap: 4,
        padding: 12
    },
    coachName: {
        color: "#F8FAFC",
        fontSize: 14,
        fontWeight: "700"
    },
    coachTitle: {
        color: "#93C5FD",
        fontSize: 12,
        fontWeight: "600"
    },
    memberCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        gap: 10,
        padding: 12
    },
    memberDetailCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        gap: 12,
        padding: 12
    },
    memberDetailHeader: {
        gap: 10
    },
    memberDetailCopy: {
        gap: 4
    },
    memberHeader: {
        flexDirection: "row",
        gap: 10,
        justifyContent: "space-between"
    },
    memberCopy: {
        flex: 1,
        gap: 4
    },
    memberActions: {
        gap: 8,
        width: 90
    },
    memberName: {
        color: "#F8FAFC",
        fontSize: 14,
        fontWeight: "700"
    },
    memberMeta: {
        color: "#93C5FD",
        fontSize: 12
    },
    memberEditor: {
        gap: 10
    },
    memberFactGrid: {
        flexDirection: "row",
        gap: 10
    },
    memberFactCard: {
        backgroundColor: "#020617",
        borderColor: "#334155",
        borderRadius: 12,
        borderWidth: 1,
        flex: 1,
        gap: 6,
        padding: 12
    },
    memberFactLabel: {
        color: "#93C5FD",
        fontSize: 11,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    memberFactValue: {
        color: "#F8FAFC",
        fontSize: 13,
        fontWeight: "700"
    },
    markChipRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    markChip: {
        backgroundColor: "#020617",
        borderColor: "#334155",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    markChipLabel: {
        color: "#E2E8F0",
        fontSize: 12,
        fontWeight: "700"
    },
    input: {
        backgroundColor: "#020617",
        borderColor: "#334155",
        borderRadius: 12,
        borderWidth: 1,
        color: "#F8FAFC",
        paddingHorizontal: 12,
        paddingVertical: 12
    },
    multilineInput: {
        minHeight: 84,
        textAlignVertical: "top"
    },
    claimedText: {
        color: "#94A3B8",
        fontSize: 12
    },
    reviewCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        gap: 8,
        padding: 12
    },
    reviewHeader: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between"
    },
    reviewLabel: {
        color: "#F8FAFC",
        flex: 1,
        fontSize: 12,
        fontWeight: "700"
    },
    reportLink: {
        color: "#FB7185",
        fontSize: 12,
        fontWeight: "700"
    },
    reviewComposer: {
        gap: 10
    },
    ratingRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    ratingChip: {
        backgroundColor: "#0F172A",
        borderColor: "#334155",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    ratingChipActive: {
        backgroundColor: "#1D4ED8",
        borderColor: "#1D4ED8"
    },
    ratingChipLabel: {
        color: "#F8FAFC",
        fontSize: 12,
        fontWeight: "700"
    }
});
