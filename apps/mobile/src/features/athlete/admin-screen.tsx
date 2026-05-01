import React from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type {
  AdminAuditAccessMode,
  AdminAuditEntry,
  AdminAuditAction,
  AdminAuditTargetType,
  AdminUserSummary,
  BrandDealOpportunity,
  ContentReportSummary,
  PendingCoachVerificationReview,
  PendingNilPartnerVerificationReview,
  ProgramMemberReconciliationCandidate
} from "@victorylap/domain";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";

type AdminScreenProps = {
  isAdminAccount: boolean;
  nilEnabled: boolean;
  activeUserId: string | null;
  adminReviewKeyInput: string;
  adminReviewNotes: string;
  adminUserSearch: string;
  adminAuditSearch: string;
  adminProgramMemberSearch: string;
  adminAuditActionFilter: AdminAuditAction | "all";
  adminAuditTargetTypeFilter: AdminAuditTargetType | "all";
  adminAuditAccessModeFilter: AdminAuditAccessMode | "all";
  adminUsers: AdminUserSummary[];
  adminAuditEntries: AdminAuditEntry[];
  pendingCoachVerifications: PendingCoachVerificationReview[];
  pendingNilPartnerVerifications: PendingNilPartnerVerificationReview[];
  contentReports: ContentReportSummary[];
  programMemberCandidates: ProgramMemberReconciliationCandidate[];
  reviewingAdminUserId: string | null;
  reviewingCoachUserId: string | null;
  reviewingNilPartnerUserId: string | null;
  reviewingReportId: string | null;
  isAdminReviewLoading: boolean;
  isAdminDealSaving: boolean;
  isAdminUsersLoading: boolean;
  isAdminProgramMembersLoading: boolean;
  isAdminAuditExporting: boolean;
  mergingProgramMemberCandidateId: string | null;
  brandDealOpportunities: BrandDealOpportunity[];
  adminBrandName: string;
  adminCampaignTitle: string;
  adminDealSummary: string;
  adminDealCompensation: string;
  adminDealDeliverables: string;
  adminDealLocationType: string;
  adminDealSportFocus: string;
  adminDealDeadline: string;
  adminVerifiedOrganization: string;
  onChangeAdminReviewKeyInput: (value: string) => void;
  onChangeAdminReviewNotes: (value: string) => void;
  onChangeAdminUserSearch: (value: string) => void;
  onChangeAdminAuditSearch: (value: string) => void;
  onChangeAdminProgramMemberSearch: (value: string) => void;
  onChangeAdminAuditActionFilter: (value: AdminAuditAction | "all") => void;
  onChangeAdminAuditTargetTypeFilter: (value: AdminAuditTargetType | "all") => void;
  onChangeAdminAuditAccessModeFilter: (value: AdminAuditAccessMode | "all") => void;
  onLoadAdminUsers: () => void;
  onLoadAdminAuditEntries: () => void;
  onExportAdminAuditEntries: () => void;
  onSetAdminUserStatus: (userId: string, isAdmin: boolean) => void;
  onLoadProgramMemberCandidates: () => void;
  onMergeProgramMembers: (targetMemberId: string, sourceMemberId: string, candidateId: string) => void;
  onLoadPendingCoachVerifications: () => void;
  onReviewCoachVerification: (userId: string, status: "verified" | "rejected") => void;
  onLoadPendingNilPartnerVerifications: () => void;
  onReviewNilPartnerVerification: (userId: string, status: "verified" | "rejected") => void;
  onLoadContentReports: () => void;
  onReviewContentReport: (reportId: string, status: "reviewed" | "dismissed" | "actioned") => void;
  onChangeAdminBrandName: (value: string) => void;
  onChangeAdminCampaignTitle: (value: string) => void;
  onChangeAdminDealSummary: (value: string) => void;
  onChangeAdminDealCompensation: (value: string) => void;
  onChangeAdminDealDeliverables: (value: string) => void;
  onChangeAdminDealLocationType: (value: string) => void;
  onChangeAdminDealSportFocus: (value: string) => void;
  onChangeAdminDealDeadline: (value: string) => void;
  onChangeAdminVerifiedOrganization: (value: string) => void;
  onCreateBrandDealOpportunity: () => void;
};

function formatCoachLevel(level: "college" | "pro"): string {
  return level === "college" ? "College" : "Pro";
}

function formatAuditAction(action: AdminAuditEntry["action"]): string {
  return action
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatAuditOutcome(outcome: AdminAuditEntry["outcome"]): string {
  return outcome.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

const AUDIT_ACTION_FILTERS: Array<{ label: string; value: AdminAuditAction | "all" }> = [
  { label: "All Actions", value: "all" },
  { label: "Role Changes", value: "admin_role_granted" },
  { label: "Role Removed", value: "admin_role_removed" },
  { label: "Coach Review", value: "coach_verification_reviewed" },
  { label: "NIL Review", value: "nil_partner_verification_reviewed" },
  { label: "Deal Publish", value: "brand_deal_published" },
  { label: "Reports", value: "content_report_reviewed" }
];

const AUDIT_TARGET_FILTERS: Array<{ label: string; value: AdminAuditTargetType | "all" }> = [
  { label: "All Targets", value: "all" },
  { label: "Users", value: "user" },
  { label: "Coach", value: "coach_verification" },
  { label: "NIL", value: "nil_partner_verification" },
  { label: "Deals", value: "brand_deal_opportunity" },
  { label: "Reports", value: "content_report" }
];

const AUDIT_ACCESS_FILTERS: Array<{ label: string; value: AdminAuditAccessMode | "all" }> = [
  { label: "All Access", value: "all" },
  { label: "Account", value: "account" },
  { label: "Key", value: "key" }
];

export function AdminScreen(props: AdminScreenProps): React.JSX.Element {
  const isUnlocked = props.isAdminAccount || props.adminReviewKeyInput.trim().length > 0;
  const openDealCount = props.brandDealOpportunities.filter((opportunity) => opportunity.status === "open").length;
  const auditActionFilters = props.nilEnabled
    ? AUDIT_ACTION_FILTERS
    : AUDIT_ACTION_FILTERS.filter((filter) => filter.value !== "nil_partner_verification_reviewed" && filter.value !== "brand_deal_published");
  const auditTargetFilters = props.nilEnabled
    ? AUDIT_TARGET_FILTERS
    : AUDIT_TARGET_FILTERS.filter((filter) => filter.value !== "nil_partner_verification" && filter.value !== "brand_deal_opportunity");

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Admin Tools</Text>
      <StatusPanel
        title={isUnlocked ? "Session unlocked" : "Session locked"}
        body={
          isUnlocked
            ? props.nilEnabled
              ? "Privileged coach review and verified NIL publishing are enabled for this session."
              : "Privileged coach review, moderation, and platform access are enabled for this session."
            : props.nilEnabled
              ? "Use an admin account or enter the admin review key to unlock coach verification review and verified NIL publishing."
              : "Use an admin account or enter the admin review key to unlock coach verification review and platform operations."
        }
      />
      <SectionCard
        title="Session Gate"
        subtitle="Admin accounts unlock automatically. The fallback admin key stays only on this device session and is never baked into Expo config."
      >
        <View style={styles.stack}>
          {props.isAdminAccount ? (
            <StatusPanel
              title="Admin account active"
              body="This signed-in account is marked as admin, so review tools and platform data load without a separate session key."
            />
          ) : (
            <TextInput
              value={props.adminReviewKeyInput}
              onChangeText={props.onChangeAdminReviewKeyInput}
              placeholder="Admin review key"
              placeholderTextColor="#64748B"
              secureTextEntry
              style={styles.input}
            />
          )}
          <TextInput
            value={props.adminReviewNotes}
            onChangeText={props.onChangeAdminReviewNotes}
            placeholder="Shared review notes"
            placeholderTextColor="#64748B"
            multiline
            style={[styles.input, styles.multilineInput]}
          />
        </View>
      </SectionCard>
      <SectionCard
        title="Admin Access"
        subtitle="Promote or demote accounts so platform operations do not depend on direct database edits."
      >
        <View style={styles.stack}>
          <TextInput
            value={props.adminUserSearch}
            onChangeText={props.onChangeAdminUserSearch}
            placeholder="Search by name, email, or city"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <ActionButton
            disabled={props.isAdminUsersLoading || !isUnlocked}
            label={props.isAdminUsersLoading ? "Loading..." : "Load Admin Users"}
            onPress={props.onLoadAdminUsers}
          />
          {props.adminUsers.length ? (
            props.adminUsers.map((user) => (
              <View key={user.id} style={styles.reviewCard}>
                <Text style={styles.reviewName}>
                  {user.displayName}
                  {user.id === props.activeUserId ? " | You" : ""}
                </Text>
                <Text style={styles.meta}>{user.email}</Text>
                <Text style={styles.reviewTitle}>{user.homeCity}</Text>
                <Text style={styles.body}>
                  {user.experienceLevel} | {user.isAdmin ? "Admin access enabled" : "Standard account"}
                </Text>
                <View style={styles.inlineActions}>
                  <ActionButton
                    disabled={props.reviewingAdminUserId === user.id || user.isAdmin}
                    label={
                      props.reviewingAdminUserId === user.id
                        ? "Working..."
                        : user.isAdmin
                          ? "Already Admin"
                          : "Grant Admin"
                    }
                    onPress={() => {
                      props.onSetAdminUserStatus(user.id, true);
                    }}
                  />
                  <ActionButton
                    disabled={props.reviewingAdminUserId === user.id || !user.isAdmin}
                    label={!user.isAdmin ? "Standard User" : "Remove Admin"}
                    onPress={() => {
                      props.onSetAdminUserStatus(user.id, false);
                    }}
                    tone="secondary"
                  />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.body}>No admin users loaded yet.</Text>
          )}
        </View>
      </SectionCard>
      <SectionCard
        title="Program Member Reconciliation"
        subtitle="Review likely duplicate roster and results profiles, then keep the correct record."
      >
        <View style={styles.stack}>
          <TextInput
            value={props.adminProgramMemberSearch}
            onChangeText={props.onChangeAdminProgramMemberSearch}
            placeholder="Search by school or athlete"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <ActionButton
            disabled={props.isAdminProgramMembersLoading || !isUnlocked}
            label={props.isAdminProgramMembersLoading ? "Loading..." : "Load Reconciliation Candidates"}
            onPress={props.onLoadProgramMemberCandidates}
          />
          {props.programMemberCandidates.length ? (
            props.programMemberCandidates.map((candidate) => (
              <View key={candidate.id} style={styles.reviewCard}>
                <Text style={styles.reviewName}>{candidate.schoolName}</Text>
                <Text style={styles.meta}>
                  {candidate.division.replaceAll("_", " ").toUpperCase()} | {candidate.state}
                </Text>
                <Text style={styles.reviewTitle}>{candidate.matchReason}</Text>
                <View style={styles.compareGrid}>
                  <View style={styles.compareColumn}>
                    <Text style={styles.compareHeading}>Keep Left</Text>
                    <Text style={styles.reviewName}>{candidate.leftMember.displayName}</Text>
                    <Text style={styles.meta}>
                      {[candidate.leftMember.classYear, candidate.leftMember.hometown].filter(Boolean).join(" | ") || "No class year or hometown"}
                    </Text>
                    <Text style={styles.body}>{candidate.leftMember.eventFocus}</Text>
                    <Text style={styles.body}>{candidate.leftMember.objectiveSummary}</Text>
                    <Text style={styles.meta}>Sources: {candidate.leftMember.sourceTypes.join(", ") || "none"}</Text>
                    <Text style={styles.meta}>Aliases: {candidate.leftMember.nameAliases.join(" | ")}</Text>
                    {candidate.leftMember.marksPreview.map((mark) => (
                      <Text key={`${candidate.leftMember.id}-${mark.eventName}-${mark.sourceType ?? "unknown"}`} style={styles.meta}>
                        {mark.eventName}: {mark.mark} {mark.sourceType ? `(${mark.sourceType})` : ""}
                      </Text>
                    ))}
                    <ActionButton
                      disabled={props.mergingProgramMemberCandidateId === candidate.id}
                      label={props.mergingProgramMemberCandidateId === candidate.id ? "Working..." : "Keep Left"}
                      onPress={() => {
                        props.onMergeProgramMembers(candidate.leftMember.id, candidate.rightMember.id, candidate.id);
                      }}
                    />
                  </View>
                  <View style={styles.compareColumn}>
                    <Text style={styles.compareHeading}>Keep Right</Text>
                    <Text style={styles.reviewName}>{candidate.rightMember.displayName}</Text>
                    <Text style={styles.meta}>
                      {[candidate.rightMember.classYear, candidate.rightMember.hometown].filter(Boolean).join(" | ") || "No class year or hometown"}
                    </Text>
                    <Text style={styles.body}>{candidate.rightMember.eventFocus}</Text>
                    <Text style={styles.body}>{candidate.rightMember.objectiveSummary}</Text>
                    <Text style={styles.meta}>Sources: {candidate.rightMember.sourceTypes.join(", ") || "none"}</Text>
                    <Text style={styles.meta}>Aliases: {candidate.rightMember.nameAliases.join(" | ")}</Text>
                    {candidate.rightMember.marksPreview.map((mark) => (
                      <Text key={`${candidate.rightMember.id}-${mark.eventName}-${mark.sourceType ?? "unknown"}`} style={styles.meta}>
                        {mark.eventName}: {mark.mark} {mark.sourceType ? `(${mark.sourceType})` : ""}
                      </Text>
                    ))}
                    <ActionButton
                      disabled={props.mergingProgramMemberCandidateId === candidate.id}
                      label={props.mergingProgramMemberCandidateId === candidate.id ? "Working..." : "Keep Right"}
                      onPress={() => {
                        props.onMergeProgramMembers(candidate.rightMember.id, candidate.leftMember.id, candidate.id);
                      }}
                      tone="secondary"
                    />
                  </View>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.body}>No reconciliation candidates loaded.</Text>
          )}
        </View>
      </SectionCard>
      <SectionCard
        title="Admin Activity"
        subtitle={
          props.nilEnabled
            ? "Recent privileged actions across access control, verification review, NIL publishing, and moderation."
            : "Recent privileged actions across access control, verification review, and moderation."
        }
      >
        <View style={styles.stack}>
          <TextInput
            value={props.adminAuditSearch}
            onChangeText={props.onChangeAdminAuditSearch}
            placeholder="Filter by actor, target, or notes"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <View style={styles.filterWrap}>
            {auditActionFilters.map((filter) => (
              <View key={filter.value} style={styles.filterButton}>
                <ActionButton
                  label={filter.label}
                  onPress={() => {
                    props.onChangeAdminAuditActionFilter(filter.value);
                  }}
                  tone={props.adminAuditActionFilter === filter.value ? "primary" : "secondary"}
                />
              </View>
            ))}
          </View>
          <View style={styles.filterWrap}>
            {auditTargetFilters.map((filter) => (
              <View key={filter.value} style={styles.filterButton}>
                <ActionButton
                  label={filter.label}
                  onPress={() => {
                    props.onChangeAdminAuditTargetTypeFilter(filter.value);
                  }}
                  tone={props.adminAuditTargetTypeFilter === filter.value ? "primary" : "secondary"}
                />
              </View>
            ))}
          </View>
          <View style={styles.filterWrap}>
            {AUDIT_ACCESS_FILTERS.map((filter) => (
              <View key={filter.value} style={styles.filterButton}>
                <ActionButton
                  label={filter.label}
                  onPress={() => {
                    props.onChangeAdminAuditAccessModeFilter(filter.value);
                  }}
                  tone={props.adminAuditAccessModeFilter === filter.value ? "primary" : "secondary"}
                />
              </View>
            ))}
          </View>
          <View style={styles.inlineActions}>
            <ActionButton
              disabled={!isUnlocked}
              label="Load Activity"
              onPress={props.onLoadAdminAuditEntries}
            />
            <ActionButton
              disabled={!isUnlocked || props.isAdminAuditExporting}
              label={props.isAdminAuditExporting ? "Exporting..." : "Export CSV"}
              onPress={props.onExportAdminAuditEntries}
              tone="secondary"
            />
          </View>
          {props.adminAuditEntries.length ? (
            props.adminAuditEntries.map((entry) => (
              <View key={entry.id} style={styles.reviewCard}>
                <Text style={styles.reviewName}>{formatAuditAction(entry.action)}</Text>
                <Text style={styles.reviewTitle}>{entry.targetLabel}</Text>
                <Text style={styles.meta}>
                  {entry.actorLabel} | {new Date(entry.createdAt).toLocaleString()}
                </Text>
                <Text style={styles.body}>
                  Target: {entry.targetType.replaceAll("_", " ")} | Outcome: {formatAuditOutcome(entry.outcome)} | Access: {entry.accessMode}
                </Text>
                {entry.details ? <Text style={styles.body}>{entry.details}</Text> : null}
              </View>
            ))
          ) : (
            <Text style={styles.body}>No admin activity has been recorded yet.</Text>
          )}
        </View>
      </SectionCard>
      <SectionCard
        title="Coach Verification Requests"
        subtitle="Approve or reject pending college and pro coach verification requests."
      >
        <View style={styles.stack}>
          <ActionButton
            disabled={props.isAdminReviewLoading || !isUnlocked}
            label={props.isAdminReviewLoading ? "Loading..." : "Load Pending Coach Requests"}
            onPress={props.onLoadPendingCoachVerifications}
          />
          {props.pendingCoachVerifications.length ? (
            props.pendingCoachVerifications.map((review) => (
              <View key={review.userId} style={styles.reviewCard}>
                <Text style={styles.reviewName}>{review.displayName}</Text>
                <Text style={styles.meta}>{review.email}</Text>
                <Text style={styles.reviewTitle}>
                  {review.title} | {review.organizationName}
                </Text>
                <Text style={styles.body}>Level: {formatCoachLevel(review.level)}</Text>
                {review.notes ? <Text style={styles.body}>{review.notes}</Text> : null}
                <View style={styles.inlineActions}>
                  <ActionButton
                    disabled={props.reviewingCoachUserId === review.userId}
                    label={props.reviewingCoachUserId === review.userId ? "Working..." : "Approve"}
                    onPress={() => {
                      props.onReviewCoachVerification(review.userId, "verified");
                    }}
                  />
                  <ActionButton
                    disabled={props.reviewingCoachUserId === review.userId}
                    label="Reject"
                    onPress={() => {
                      props.onReviewCoachVerification(review.userId, "rejected");
                    }}
                    tone="secondary"
                  />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.body}>No pending coach requests right now.</Text>
          )}
        </View>
      </SectionCard>
      {props.nilEnabled ? (
        <>
          <SectionCard
            title="Deal Partner Requests"
            subtitle="Approve or reject brand, collective, and partner accounts that want to publish NIL deals."
          >
            <View style={styles.stack}>
              <ActionButton
                disabled={props.isAdminReviewLoading || !isUnlocked}
                label={props.isAdminReviewLoading ? "Loading..." : "Load Pending NIL Requests"}
                onPress={props.onLoadPendingNilPartnerVerifications}
                tone="secondary"
              />
              {props.pendingNilPartnerVerifications.length ? (
                props.pendingNilPartnerVerifications.map((review) => (
                  <View key={review.userId} style={styles.reviewCard}>
                    <Text style={styles.reviewName}>{review.displayName}</Text>
                    <Text style={styles.meta}>{review.email}</Text>
                    <Text style={styles.reviewTitle}>
                      {review.title} | {review.organizationName}
                    </Text>
                    {review.website ? <Text style={styles.meta}>{review.website}</Text> : null}
                    {review.notes ? <Text style={styles.body}>{review.notes}</Text> : null}
                    <View style={styles.inlineActions}>
                      <ActionButton
                        disabled={props.reviewingNilPartnerUserId === review.userId}
                        label={props.reviewingNilPartnerUserId === review.userId ? "Working..." : "Approve"}
                        onPress={() => {
                          props.onReviewNilPartnerVerification(review.userId, "verified");
                        }}
                      />
                      <ActionButton
                        disabled={props.reviewingNilPartnerUserId === review.userId}
                        label="Reject"
                        onPress={() => {
                          props.onReviewNilPartnerVerification(review.userId, "rejected");
                        }}
                        tone="secondary"
                      />
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.body}>No pending deal partner requests right now.</Text>
              )}
            </View>
          </SectionCard>
          <SectionCard
            title="Verified NIL Publishing"
            subtitle={`There are currently ${openDealCount} open NIL opportunities live in Victory Lap.`}
          >
            <View style={styles.stack}>
              <TextInput
                value={props.adminBrandName}
                onChangeText={props.onChangeAdminBrandName}
                placeholder="Brand name"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminCampaignTitle}
                onChangeText={props.onChangeAdminCampaignTitle}
                placeholder="Campaign title"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminVerifiedOrganization}
                onChangeText={props.onChangeAdminVerifiedOrganization}
                placeholder="Verified organization label"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminDealCompensation}
                onChangeText={props.onChangeAdminDealCompensation}
                placeholder="Compensation"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminDealLocationType}
                onChangeText={props.onChangeAdminDealLocationType}
                placeholder="Location type"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminDealSportFocus}
                onChangeText={props.onChangeAdminDealSportFocus}
                placeholder="Sport focus"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminDealDeadline}
                onChangeText={props.onChangeAdminDealDeadline}
                placeholder="Application deadline (ISO format)"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={props.adminDealSummary}
                onChangeText={props.onChangeAdminDealSummary}
                placeholder="Campaign summary"
                placeholderTextColor="#64748B"
                multiline
                style={[styles.input, styles.multilineInput]}
              />
              <TextInput
                value={props.adminDealDeliverables}
                onChangeText={props.onChangeAdminDealDeliverables}
                placeholder="Deliverables"
                placeholderTextColor="#64748B"
                multiline
                style={[styles.input, styles.multilineInput]}
              />
              <ActionButton
                disabled={props.isAdminDealSaving || !isUnlocked}
                label={props.isAdminDealSaving ? "Publishing..." : "Publish Verified Deal"}
                onPress={props.onCreateBrandDealOpportunity}
              />
            </View>
          </SectionCard>
        </>
      ) : null}
      <SectionCard
        title="Moderation Reports"
        subtitle={
          props.nilEnabled
            ? "Review reports from chats, social posts, and NIL applications."
            : "Review reports from chats and social posts."
        }
      >
        <View style={styles.stack}>
          <ActionButton
            disabled={props.isAdminReviewLoading || !isUnlocked}
            label={props.isAdminReviewLoading ? "Loading..." : "Load Moderation Reports"}
            onPress={props.onLoadContentReports}
            tone="secondary"
          />
          {props.contentReports.length ? (
            props.contentReports.map((report) => (
              <View key={report.id} style={styles.reviewCard}>
                <Text style={styles.reviewName}>{report.reporterName}</Text>
                <Text style={styles.meta}>{report.targetType.replaceAll("_", " ").toUpperCase()}</Text>
                <Text style={styles.reviewTitle}>{report.targetSummary}</Text>
                <Text style={styles.body}>Reason: {report.reason}</Text>
                {report.details ? <Text style={styles.body}>{report.details}</Text> : null}
                <Text style={styles.meta}>Status: {report.status.toUpperCase()}</Text>
                <View style={styles.inlineActions}>
                  <ActionButton
                    disabled={props.reviewingReportId === report.id}
                    label={props.reviewingReportId === report.id ? "Working..." : "Review"}
                    onPress={() => {
                      props.onReviewContentReport(report.id, "reviewed");
                    }}
                  />
                  <ActionButton
                    disabled={props.reviewingReportId === report.id}
                    label="Action"
                    onPress={() => {
                      props.onReviewContentReport(report.id, "actioned");
                    }}
                    tone="secondary"
                  />
                  <ActionButton
                    disabled={props.reviewingReportId === report.id}
                    label="Dismiss"
                    onPress={() => {
                      props.onReviewContentReport(report.id, "dismissed");
                    }}
                    tone="secondary"
                  />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.body}>No moderation reports loaded yet.</Text>
          )}
        </View>
      </SectionCard>
    </ScrollView>
  );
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
