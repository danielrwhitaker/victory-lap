import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { RecruitingProgramCard } from "./recruiting-program-card";
import { RecruitingProgramSummaryCard } from "./recruiting-program-summary-card";
import { SectionCard } from "./section-card";
export function RecruitingScreen(props) {
    const isVerifiedCoach = props.coachVerification?.status === "verified";
    const canManagePrograms = isVerifiedCoach || props.coachModeEnabled;
    const [compareProgramIds, setCompareProgramIds] = useState([]);
    const [selectedProgramId, setSelectedProgramId] = useState(null);
    const [watchlistEvent, setWatchlistEvent] = useState("all");
    const [watchlistDivision, setWatchlistDivision] = useState("all");
    const [watchlistState, setWatchlistState] = useState("all");
    const searchValue = props.programsQuery.search ?? "";
    const levelFilter = props.programsQuery.level ?? "all";
    const sourceFilter = props.programsQuery.source ?? "all";
    const savedOnly = props.programsQuery.savedOnly ?? false;
    const sortMode = props.programsQuery.sort ?? "recommended";
    const divisionChoices = props.programLevel === "pro"
        ? ["pro"]
        : ["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa"];
    const comparedPrograms = useMemo(() => props.programs.filter((program) => compareProgramIds.includes(program.id)), [compareProgramIds, props.programs]);
    const selectedProgram = useMemo(() => props.programs.find((program) => program.id === selectedProgramId) ?? null, [props.programs, selectedProgramId]);
    const watchlistEventOptions = useMemo(() => {
        const eventNames = new Set();
        props.personalBests.forEach((personalBest) => eventNames.add(personalBest.eventName));
        props.programs.forEach((program) => {
            program.standards.forEach((standard) => eventNames.add(standard.eventName));
            program.estimatedBands.forEach((band) => eventNames.add(band.eventName));
        });
        return [...eventNames].sort((left, right) => left.localeCompare(right));
    }, [props.personalBests, props.programs]);
    const watchlistStateOptions = useMemo(() => {
        const states = new Set();
        props.programs.forEach((program) => {
            if (program.state) {
                states.add(program.state);
            }
        });
        return [...states].sort((left, right) => left.localeCompare(right));
    }, [props.programs]);
    const displayedPrograms = useMemo(() => props.programs.filter((program) => {
        if (watchlistDivision !== "all" && program.division !== watchlistDivision) {
            return false;
        }
        if (watchlistState !== "all" && program.state !== watchlistState) {
            return false;
        }
        if (watchlistEvent !== "all") {
            const normalizedEvent = watchlistEvent.trim().toLowerCase();
            const eventMatches = program.standards.some((standard) => standard.eventName.trim().toLowerCase() === normalizedEvent) ||
                program.estimatedBands.some((band) => band.eventName.trim().toLowerCase() === normalizedEvent) ||
                program.members.some((member) => member.marks.some((mark) => mark.eventName.trim().toLowerCase() === normalizedEvent));
            if (!eventMatches) {
                return false;
            }
        }
        return true;
    }), [props.programs, watchlistDivision, watchlistEvent, watchlistState]);
    function cycleLevelFilter() {
        props.onChangeProgramsQuery({
            ...props.programsQuery,
            level: levelFilter === "all" ? "college" : levelFilter === "college" ? "pro" : "all"
        });
    }
    function cycleSourceFilter() {
        const options = ["all", "verified_program", "official_results", "identity_enriched", "directory_only"];
        const currentIndex = options.indexOf(sourceFilter);
        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
        props.onChangeProgramsQuery({
            ...props.programsQuery,
            source: options[nextIndex]
        });
    }
    function toggleCompareProgram(programId) {
        setCompareProgramIds((current) => {
            if (current.includes(programId)) {
                return current.filter((id) => id !== programId);
            }
            return [...current, programId].slice(-3);
        });
    }
    function cycleWatchlistEvent() {
        const options = ["all", ...watchlistEventOptions];
        const currentIndex = options.indexOf(watchlistEvent);
        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
        setWatchlistEvent(options[nextIndex]);
    }
    function cycleWatchlistDivision() {
        const options = ["all", "ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"];
        const currentIndex = options.indexOf(watchlistDivision);
        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
        setWatchlistDivision(options[nextIndex]);
    }
    function cycleWatchlistState() {
        const options = ["all", ...watchlistStateOptions];
        const currentIndex = options.indexOf(watchlistState);
        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
        setWatchlistState(options[nextIndex]);
    }
    if (selectedProgram) {
        return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsxs(View, { style: styles.detailHeader, children: [_jsx(ActionButton, { label: "Back to Programs", onPress: () => setSelectedProgramId(null), tone: "secondary" }), _jsxs(View, { style: styles.detailHeaderCopy, children: [_jsx(Text, { style: styles.title, children: selectedProgram.schoolName }), _jsx(Text, { style: styles.detailSubtitle, children: "Full program page with source context, roster, reviews, standards, contacts, and coach-managed details." })] })] }), _jsx(RecruitingProgramCard, { program: selectedProgram, personalBests: props.personalBests, isCompareSelected: compareProgramIds.includes(selectedProgram.id), isReviewSubmitting: props.reviewSubmittingProgramId === selectedProgram.id, isClaimingProgram: props.claimingProgramId === selectedProgram.id, canClaimProgram: canManagePrograms && Boolean(selectedProgram.claimableByCoach), claimingMemberId: props.claimingMemberId, savingMemberId: props.savingMemberId, onToggleBookmark: () => props.onToggleBookmark(selectedProgram.id), onToggleCompare: () => toggleCompareProgram(selectedProgram.id), onEditProgram: () => props.onSelectProgramForEdit(selectedProgram), onClaimProgram: () => props.onClaimProgram(selectedProgram.id), onSubmitReview: (input) => props.onSubmitReview(selectedProgram.id, input), onClaimMember: props.onClaimMember, onSaveMemberProfile: props.onSaveMemberProfile, onStartConversation: props.onStartConversation, onReportReview: props.onReportReview })] }));
    }
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Programs" }), _jsx(StatusPanel, { title: "Saved programs", body: `${props.bookmarkCount} program${props.bookmarkCount === 1 ? "" : "s"} saved for comparison.` }), _jsx(SectionCard, { title: "Watchlist", subtitle: "Shape the program feed around your events, level targets, and geography.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: `Event: ${watchlistEvent === "all" ? "All" : watchlistEvent}`, onPress: cycleWatchlistEvent, tone: "secondary" }), _jsx(ActionButton, { label: `Division: ${watchlistDivision === "all" ? "All" : watchlistDivision.replaceAll("_", " ").toUpperCase()}`, onPress: cycleWatchlistDivision, tone: "secondary" }), _jsx(ActionButton, { label: `State: ${watchlistState === "all" ? "All" : watchlistState}`, onPress: cycleWatchlistState, tone: "secondary" }), _jsx(ActionButton, { label: "Reset", onPress: () => {
                                        setWatchlistEvent("all");
                                        setWatchlistDivision("all");
                                        setWatchlistState("all");
                                    }, tone: "secondary" })] }), _jsx(Text, { style: styles.discoveryMeta, children: props.personalBests.length
                                ? `${props.personalBests.length} verified personal best${props.personalBests.length === 1 ? "" : "s"} available for fit matching.`
                                : "Add verified personal bests in Profile to unlock fit matching." })] }) }), _jsx(SectionCard, { title: "Discover", subtitle: "Search, filter, and compare schools or pro groups.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: (value) => {
                                props.onChangeProgramsQuery({
                                    ...props.programsQuery,
                                    search: value
                                });
                            }, placeholder: "Search by school, city, conference, or culture", placeholderTextColor: "#64748B", style: styles.input, value: searchValue }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: `Level: ${levelFilter === "all" ? "All" : levelFilter === "college" ? "College" : "Pro"}`, onPress: cycleLevelFilter, tone: "secondary" }), _jsx(ActionButton, { label: `Source: ${sourceFilter === "all"
                                        ? "All"
                                        : sourceFilter === "verified_program"
                                            ? "Verified"
                                            : sourceFilter === "official_results"
                                                ? "Official"
                                                : sourceFilter === "identity_enriched"
                                                    ? "Enriched"
                                                    : "Directory"}`, onPress: cycleSourceFilter, tone: "secondary" }), _jsx(ActionButton, { label: savedOnly ? "Saved Only" : "All Programs", onPress: () => {
                                        props.onChangeProgramsQuery({
                                            ...props.programsQuery,
                                            savedOnly: !savedOnly
                                        });
                                    }, tone: "secondary" }), _jsx(ActionButton, { label: sortMode === "recommended" ? "Sort: Recommended" : "Sort: A-Z", onPress: () => {
                                        props.onChangeProgramsQuery({
                                            ...props.programsQuery,
                                            sort: sortMode === "recommended" ? "alphabetical" : "recommended"
                                        });
                                    }, tone: "secondary" })] }), _jsx(Text, { style: styles.discoveryMeta, children: props.isProgramsLoading
                                ? "Refreshing program database..."
                                : `${displayedPrograms.length} program${displayedPrograms.length === 1 ? "" : "s"} match these filters.` })] }) }), comparedPrograms.length ? (_jsx(SectionCard, { title: "Compare", subtitle: "Keep up to three programs side by side while you decide where to reach out.", children: _jsx(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false, children: _jsx(View, { style: styles.compareRow, children: comparedPrograms.map((program) => (_jsxs(View, { style: styles.compareCard, children: [_jsx(Text, { style: styles.compareSchool, children: program.schoolName }), _jsx(Text, { style: styles.compareMeta, children: program.division.replaceAll("_", " ").toUpperCase() }), _jsxs(Text, { style: styles.compareMetric, children: ["Roster ", program.rosterSize] }), _jsxs(Text, { style: styles.compareMetric, children: ["Completeness ", program.compareMetrics.completenessScore, "/100 |", " ", program.compareMetrics.completenessTier] }), _jsx(Text, { style: styles.compareMetric, children: program.compareMetrics.sourceLabel }), _jsxs(Text, { style: styles.compareMetric, children: [program.compareMetrics.reviewCount, " review", program.compareMetrics.reviewCount === 1 ? "" : "s", program.compareMetrics.verifiedReviewCount
                                            ? ` | ${program.compareMetrics.verifiedReviewCount} verified`
                                            : ""] }), _jsxs(Text, { style: styles.compareMetric, children: [program.compareMetrics.currentMemberCount, " current member", program.compareMetrics.currentMemberCount === 1 ? "" : "s", program.compareMetrics.claimedMemberCount
                                            ? ` | ${program.compareMetrics.claimedMemberCount} claimed`
                                            : ""] }), _jsxs(Text, { style: styles.compareMetric, children: ["Contact ", program.compareMetrics.contactLevel.replaceAll("_", " ")] }), program.compareMetrics.missingSignals.length ? (_jsxs(Text, { style: styles.compareMetric, children: ["Missing ", program.compareMetrics.missingSignals.slice(0, 2).join(" | ").replaceAll("_", " ")] })) : null, program.compareMetrics.freshmanEntryBand ? (_jsxs(Text, { style: styles.compareBand, children: ["Entry band ", program.compareMetrics.freshmanEntryBand] })) : null, program.estimatedBands.slice(0, 2).map((band) => (_jsxs(Text, { style: styles.compareBand, children: [band.eventName, ": ", band.topMark, " to ", band.floorMark] }, `${program.id}-${band.eventName}`)))] }, program.id))) }) }) })) : null, canManagePrograms ? (_jsx(SectionCard, { title: props.editingProgramId ? "Edit Program Page" : "Coach Program Page", subtitle: "Verified coaches can publish or update contacts, standards, roster notes, and objective program details.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: props.onChangeProgramSchoolName, placeholder: "Program or school name", placeholderTextColor: "#64748B", style: styles.input, value: props.programSchoolName }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: `Level: ${props.programLevel === "college" ? "College" : "Pro"}`, onPress: () => {
                                        props.onChangeProgramLevel(props.programLevel === "college" ? "pro" : "college");
                                    }, tone: "secondary" }), _jsx(ActionButton, { label: `Division: ${props.programDivision.replaceAll("_", " ").toUpperCase()}`, onPress: () => {
                                        const currentIndex = divisionChoices.indexOf(props.programDivision);
                                        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % divisionChoices.length : 0;
                                        props.onChangeProgramDivision(divisionChoices[nextIndex]);
                                    }, tone: "secondary" })] }), _jsx(TextInput, { onChangeText: props.onChangeProgramCity, placeholder: "City", placeholderTextColor: "#64748B", style: styles.input, value: props.programCity }), _jsx(TextInput, { onChangeText: props.onChangeProgramState, placeholder: "State", placeholderTextColor: "#64748B", style: styles.input, value: props.programState }), _jsx(TextInput, { onChangeText: props.onChangeProgramConference, placeholder: "Conference or circuit", placeholderTextColor: "#64748B", style: styles.input, value: props.programConference }), _jsx(TextInput, { onChangeText: props.onChangeProgramWebsite, placeholder: "Program website", placeholderTextColor: "#64748B", style: styles.input, value: props.programWebsite }), _jsx(TextInput, { onChangeText: props.onChangeProgramCoachContactName, placeholder: "Coach contact name", placeholderTextColor: "#64748B", style: styles.input, value: props.programCoachContactName }), _jsx(TextInput, { autoCapitalize: "none", keyboardType: "email-address", onChangeText: props.onChangeProgramCoachContactEmail, placeholder: "Coach contact email", placeholderTextColor: "#64748B", style: styles.input, value: props.programCoachContactEmail }), _jsx(TextInput, { autoCapitalize: "none", keyboardType: "email-address", onChangeText: props.onChangeProgramAdmissionsContactEmail, placeholder: "Admissions office email", placeholderTextColor: "#64748B", style: styles.input, value: props.programAdmissionsContactEmail }), _jsx(TextInput, { onChangeText: props.onChangeProgramCrossCountryFocus, placeholder: "Training or XC focus", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.programCrossCountryFocus, multiline: true }), _jsx(TextInput, { onChangeText: props.onChangeProgramCultureNote, placeholder: "Culture note", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.programCultureNote, multiline: true }), _jsx(TextInput, { keyboardType: "number-pad", onChangeText: props.onChangeProgramRosterSize, placeholder: "Roster size", placeholderTextColor: "#64748B", style: styles.input, value: props.programRosterSize }), _jsx(TextInput, { multiline: true, onChangeText: props.onChangeProgramStandardsText, placeholder: "Standards, one per line: 1600m|4:22|target", placeholderTextColor: "#64748B", style: [styles.input, styles.standardsInput], value: props.programStandardsText }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { disabled: props.isProgramSaving, label: props.isProgramSaving
                                        ? "Saving..."
                                        : props.editingProgramId
                                            ? "Update Program"
                                            : "Publish Program", onPress: props.onCreateProgram }), props.editingProgramId ? (_jsx(ActionButton, { label: "Cancel", onPress: props.onCancelEditingProgram, tone: "secondary" })) : null] })] }) })) : null, displayedPrograms.length ? (displayedPrograms.map((program) => (_jsx(RecruitingProgramSummaryCard, { program: program, isCompareSelected: compareProgramIds.includes(program.id), isClaimingProgram: props.claimingProgramId === program.id, canClaimProgram: canManagePrograms && Boolean(program.claimableByCoach), onOpen: () => setSelectedProgramId(program.id), onToggleBookmark: () => props.onToggleBookmark(program.id), onToggleCompare: () => toggleCompareProgram(program.id), onClaimProgram: () => props.onClaimProgram(program.id) }, program.id)))) : (_jsx(StatusPanel, { title: "No programs match", body: "Try widening your event, division, or state watchlist filters." }))] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    detailHeader: {
        gap: 12
    },
    detailHeaderCopy: {
        gap: 4
    },
    detailSubtitle: {
        color: "#94A3B8",
        fontSize: 13,
        lineHeight: 19
    },
    stack: { gap: 12 },
    inlineActions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10
    },
    discoveryMeta: {
        color: "#94A3B8",
        fontSize: 12
    },
    compareRow: {
        flexDirection: "row",
        gap: 12
    },
    compareCard: {
        backgroundColor: "#0F172A",
        borderColor: "#334155",
        borderRadius: 16,
        borderWidth: 1,
        gap: 6,
        padding: 14,
        width: 220
    },
    compareSchool: {
        color: "#F8FAFC",
        fontSize: 15,
        fontWeight: "800"
    },
    compareMeta: {
        color: "#7DD3FC",
        fontSize: 12
    },
    compareMetric: {
        color: "#CBD5E1",
        fontSize: 12,
        lineHeight: 18
    },
    compareBand: {
        color: "#93C5FD",
        fontSize: 12,
        lineHeight: 18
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
    },
    standardsInput: {
        minHeight: 120,
        textAlignVertical: "top"
    }
});
