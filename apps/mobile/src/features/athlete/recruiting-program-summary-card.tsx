import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { RecruitingProgram } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

type RecruitingProgramSummaryCardProps = {
  program: RecruitingProgram;
  isCompareSelected: boolean;
  isClaimingProgram: boolean;
  canClaimProgram: boolean;
  onOpen: () => void;
  onToggleBookmark: () => void;
  onToggleCompare: () => void;
  onClaimProgram: () => void;
};

export function RecruitingProgramSummaryCard({
  program,
  isCompareSelected,
  isClaimingProgram,
  canClaimProgram,
  onOpen,
  onToggleBookmark,
  onToggleCompare,
  onClaimProgram
}: RecruitingProgramSummaryCardProps): React.JSX.Element {
  const completenessLabel =
    program.compareMetrics.completenessTier === "complete"
      ? "Complete"
      : program.compareMetrics.completenessTier === "strong"
        ? "Strong"
        : program.compareMetrics.completenessTier === "developing"
          ? "Developing"
          : "Minimal";
  const highlightBand =
    program.compareMetrics.freshmanEntryBand ??
    (program.estimatedBands.length ? `${program.estimatedBands[0].eventName} ${program.estimatedBands[0].topMark}` : undefined);

  const dataStatusLabel =
    program.compareMetrics.dataStatus === "verified_program"
      ? "Verified"
      : program.compareMetrics.dataStatus === "official_results"
        ? "Official results"
        : program.compareMetrics.dataStatus === "identity_enriched"
          ? "School profile"
          : "Directory only";
  const entryBandLabel =
    program.compareMetrics.entryBandStatus === "verified"
      ? "Verified bands"
      : program.compareMetrics.entryBandStatus === "estimated"
        ? "Estimated bands"
        : "Bands pending";
  const contactLabel =
    program.compareMetrics.contactLevel === "coach_and_admissions"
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

  return (
    <Pressable onPress={onOpen} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.school}>{program.schoolName}</Text>
          <Text style={styles.meta}>
            {program.division.replaceAll("_", " ").toUpperCase()} | {program.city}, {program.state}
          </Text>
          <Text style={styles.sourceLabel}>{program.compareMetrics.sourceLabel}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillLabel}>{program.level === "college" ? "College" : "Pro"}</Text>
        </View>
      </View>

      <Text numberOfLines={2} style={styles.body}>
        {program.crossCountryFocus}
      </Text>

      <View style={styles.statRow}>
        {quickStats.map((stat) => (
          <View key={stat} style={styles.statChip}>
            <Text style={styles.statLabel}>{stat}</Text>
          </View>
        ))}
      </View>

      <View style={styles.statusRow}>
        <View style={styles.statusChip}>
          <Text style={styles.statusLabel}>
            {completenessLabel} {program.compareMetrics.completenessScore}/100
          </Text>
        </View>
        {[dataStatusLabel, entryBandLabel, contactLabel].map((label) => (
          <View key={label} style={styles.statusChip}>
            <Text style={styles.statusLabel}>{label}</Text>
          </View>
        ))}
        {missingLabels.map((label) => (
          <View key={label} style={styles.statusChipMuted}>
            <Text style={styles.statusLabelMuted}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.detailGrid}>
        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>Entry Band</Text>
          <Text style={styles.detailValue}>{highlightBand ?? "Building"}</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>Contact</Text>
          <Text style={styles.detailValue}>{contactLabel}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <ActionButton
          label={program.isBookmarked ? "Saved" : "Save"}
          onPress={onToggleBookmark}
          tone={program.isBookmarked ? "secondary" : "primary"}
        />
        <ActionButton
          label={isCompareSelected ? "Comparing" : "Compare"}
          onPress={onToggleCompare}
          tone="secondary"
        />
        {canClaimProgram ? (
          <ActionButton
            label={isClaimingProgram ? "Claiming..." : "Claim Team"}
            onPress={onClaimProgram}
            tone="secondary"
            disabled={isClaimingProgram}
          />
        ) : null}
        <ActionButton label="Open" onPress={onOpen} tone="secondary" />
      </View>
    </Pressable>
  );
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
