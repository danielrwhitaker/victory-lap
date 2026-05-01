import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ActionButton } from "../home/action-button";
export function RecruitingProgramSummaryCard({ program, isCompareSelected, isClaimingProgram, canClaimProgram, onOpen, onToggleBookmark, onToggleCompare, onClaimProgram }) {
    const completenessLabel = program.compareMetrics.completenessTier === "complete"
        ? "Complete"
        : program.compareMetrics.completenessTier === "strong"
            ? "Strong"
            : program.compareMetrics.completenessTier === "developing"
                ? "Developing"
                : "Minimal";
    const highlightBand = program.compareMetrics.freshmanEntryBand ??
        (program.estimatedBands.length ? `${program.estimatedBands[0].eventName} ${program.estimatedBands[0].topMark}` : undefined);
    const dataStatusLabel = program.compareMetrics.dataStatus === "verified_program"
        ? "Verified"
        : program.compareMetrics.dataStatus === "official_results"
            ? "Official results"
            : program.compareMetrics.dataStatus === "identity_enriched"
                ? "School profile"
                : "Directory only";
    const entryBandLabel = program.compareMetrics.entryBandStatus === "verified"
        ? "Verified bands"
        : program.compareMetrics.entryBandStatus === "estimated"
            ? "Estimated bands"
            : "Bands pending";
    const contactLabel = program.compareMetrics.contactLevel === "coach_and_admissions"
        ? "Coach + admissions"
        : program.compareMetrics.contactLevel === "coach_only"
            ? "Coach listed"
            : program.compareMetrics.contactLevel === "admissions_only"
                ? "Admissions listed"
                : program.compareMetrics.contactLevel === "website_only"
                    ? "Website only"
                    : "Contacts pending";
    const quickStats = [
        `${program.rosterSize} roster`,
        `${program.compareMetrics.reviewCount} review${program.compareMetrics.reviewCount === 1 ? "" : "s"}`,
        `${program.compareMetrics.currentMemberCount} current`
    ];
    const missingLabels = program.compareMetrics.missingSignals.slice(0, 2).map((signal) => {
        switch (signal) {
            case "missing_entry_bands":
                return "Bands needed";
            case "missing_direct_contacts":
                return "Direct contact needed";
            case "missing_admissions_contact":
                return "Admissions needed";
            case "missing_current_roster":
                return "Roster needed";
            case "missing_program_notes":
                return "Notes needed";
            case "missing_reviews":
                return "Reviews needed";
            default:
                return signal;
        }
    });
    return (_jsxs(Pressable, { onPress: onOpen, style: styles.card, children: [_jsxs(View, { style: styles.headerRow, children: [_jsxs(View, { style: styles.headerCopy, children: [_jsx(Text, { style: styles.school, children: program.schoolName }), _jsxs(Text, { style: styles.meta, children: [program.division.replaceAll("_", " ").toUpperCase(), " | ", program.city, ", ", program.state] }), _jsx(Text, { style: styles.sourceLabel, children: program.compareMetrics.sourceLabel })] }), _jsx(View, { style: styles.pill, children: _jsx(Text, { style: styles.pillLabel, children: program.level === "college" ? "College" : "Pro" }) })] }), _jsx(Text, { numberOfLines: 2, style: styles.body, children: program.crossCountryFocus }), _jsx(View, { style: styles.statRow, children: quickStats.map((stat) => (_jsx(View, { style: styles.statChip, children: _jsx(Text, { style: styles.statLabel, children: stat }) }, stat))) }), _jsxs(View, { style: styles.statusRow, children: [_jsx(View, { style: styles.statusChip, children: _jsxs(Text, { style: styles.statusLabel, children: [completenessLabel, " ", program.compareMetrics.completenessScore, "/100"] }) }), [dataStatusLabel, entryBandLabel, contactLabel].map((label) => (_jsx(View, { style: styles.statusChip, children: _jsx(Text, { style: styles.statusLabel, children: label }) }, label))), missingLabels.map((label) => (_jsx(View, { style: styles.statusChipMuted, children: _jsx(Text, { style: styles.statusLabelMuted, children: label }) }, label)))] }), _jsxs(View, { style: styles.detailGrid, children: [_jsxs(View, { style: styles.detailCard, children: [_jsx(Text, { style: styles.detailTitle, children: "Entry Band" }), _jsx(Text, { style: styles.detailValue, children: highlightBand ?? "Building" })] }), _jsxs(View, { style: styles.detailCard, children: [_jsx(Text, { style: styles.detailTitle, children: "Contact" }), _jsx(Text, { style: styles.detailValue, children: contactLabel })] })] }), _jsxs(View, { style: styles.actionRow, children: [_jsx(ActionButton, { label: program.isBookmarked ? "Saved" : "Save", onPress: onToggleBookmark, tone: program.isBookmarked ? "secondary" : "primary" }), _jsx(ActionButton, { label: isCompareSelected ? "Comparing" : "Compare", onPress: onToggleCompare, tone: "secondary" }), canClaimProgram ? (_jsx(ActionButton, { label: isClaimingProgram ? "Claiming..." : "Claim Team", onPress: onClaimProgram, tone: "secondary", disabled: isClaimingProgram })) : null, _jsx(ActionButton, { label: "Open", onPress: onOpen, tone: "secondary" })] })] }));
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
        alignItems: "flex-start",
        flexDirection: "row",
        gap: 12,
        justifyContent: "space-between"
    },
    headerCopy: {
        flex: 1,
        gap: 4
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
    sourceLabel: {
        color: "#FDE68A",
        fontSize: 12,
        lineHeight: 18
    },
    pill: {
        backgroundColor: "#0F172A",
        borderColor: "#334155",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    pillLabel: {
        color: "#E2E8F0",
        fontSize: 11,
        fontWeight: "800"
    },
    body: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 19
    },
    statRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    statusRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    statChip: {
        backgroundColor: "#0F172A",
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    statLabel: {
        color: "#CBD5E1",
        fontSize: 11,
        fontWeight: "700"
    },
    statusChip: {
        backgroundColor: "#1E293B",
        borderColor: "#334155",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    statusLabel: {
        color: "#E2E8F0",
        fontSize: 11,
        fontWeight: "700"
    },
    statusChipMuted: {
        backgroundColor: "#0F172A",
        borderColor: "#1F2937",
        borderRadius: 999,
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    statusLabelMuted: {
        color: "#93C5FD",
        fontSize: 11,
        fontWeight: "700"
    },
    detailGrid: {
        flexDirection: "row",
        gap: 10
    },
    detailCard: {
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
        borderRadius: 14,
        borderWidth: 1,
        flex: 1,
        gap: 6,
        padding: 12
    },
    detailTitle: {
        color: "#93C5FD",
        fontSize: 11,
        fontWeight: "700",
        textTransform: "uppercase"
    },
    detailValue: {
        color: "#F8FAFC",
        fontSize: 13,
        fontWeight: "700"
    },
    actionRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10
    }
});
