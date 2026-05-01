import React from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type {
  CoachVerification,
  ContentReportSummary,
  NilPartnerVerification,
  PendingPersonalBestReview,
  UserProfile,
  VerifiedPersonalBest
} from "@victorylap/domain";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { ProfileEditorCard } from "../settings/profile-editor-card";
import { ProviderStatusCard } from "../settings/provider-status-card";
import { SettingsCard } from "../settings/settings-card";
import { SectionCard } from "./section-card";

type ProfileScreenProps = {
  activeUser: UserProfile | null;
  showAthleteSections: boolean;
  showCoachSections: boolean;
  showNilPartnerSections: boolean;
  showOperationalPanels: boolean;
  displayName: string;
  homeCity: string;
  shareOnlineStatus: boolean;
  weeklyMileageTarget: string;
  onChangeDisplayName: (value: string) => void;
  onChangeHomeCity: (value: string) => void;
  onToggleShareOnlineStatus: () => void;
  onChangeWeeklyMileageTarget: (value: string) => void;
  onSaveProfile: () => void;
  isProfileSaving: boolean;
  providerAccount?: {
    id: string;
    provider: string;
    providerAthleteId: string | null;
    syncStatus: string;
    expiresAt: string | null;
    lastSyncedAt: string | null;
  } | null;
  apiBaseUrl: string;
  statusMessage: string;
  notificationSummary: string;
  onConnectStrava: () => void;
  onSyncStrava: () => void;
  isSyncing: boolean;
  coachVerification: CoachVerification | null;
  coachOrganizationName: string;
  coachVerificationLevel: "college" | "pro";
  coachTitle: string;
  coachVerificationNotes: string;
  onChangeCoachOrganizationName: (value: string) => void;
  onChangeCoachVerificationLevel: (value: "college" | "pro") => void;
  onChangeCoachTitle: (value: string) => void;
  onChangeCoachVerificationNotes: (value: string) => void;
  onSubmitCoachVerificationRequest: () => void;
  isCoachVerificationSaving: boolean;
  nilPartnerVerification: NilPartnerVerification | null;
  nilOrganizationName: string;
  nilTitle: string;
  nilWebsite: string;
  nilNotes: string;
  onChangeNilOrganizationName: (value: string) => void;
  onChangeNilTitle: (value: string) => void;
  onChangeNilWebsite: (value: string) => void;
  onChangeNilNotes: (value: string) => void;
  onSubmitNilPartnerVerificationRequest: () => void;
  isNilPartnerVerificationSaving: boolean;
  myContentReports: ContentReportSummary[];
  personalBests: VerifiedPersonalBest[];
  pendingPersonalBestReviews: PendingPersonalBestReview[];
  reviewingPersonalBestId: string | null;
  onReviewPersonalBest: (personalBestId: string, status: "verified" | "rejected") => void;
  personalBestEventName: string;
  personalBestMark: string;
  personalBestSeason: string;
  personalBestSourceNote: string;
  onChangePersonalBestEventName: (value: string) => void;
  onChangePersonalBestMark: (value: string) => void;
  onChangePersonalBestSeason: (value: string) => void;
  onChangePersonalBestSourceNote: (value: string) => void;
  onSubmitPersonalBest: () => void;
  isPersonalBestSaving: boolean;
  onSignOut: () => void;
};

function formatVerificationLabel(verification: CoachVerification | null): string {
  if (!verification) {
    return "No coach verification on file";
  }

  return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}

function formatNilVerificationLabel(verification: NilPartnerVerification | null): string {
  if (!verification) {
    return "No deal partner verification on file";
  }

  return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}

export function ProfileScreen(props: ProfileScreenProps): React.JSX.Element {
  const runtimeConfig = useMobileRuntimeConfig();
  const isVerifiedCoach = props.showCoachSections && props.coachVerification?.status === "verified";
  const isVerifiedNilPartner = props.showNilPartnerSections && props.nilPartnerVerification?.status === "verified";
  const isReleaseVariant = runtimeConfig.isReleasePresentation;
  const showOperationalPanels = !isReleaseVariant && props.showOperationalPanels;
  const roleLabels = [
    props.showAthleteSections ? "Athlete" : null,
    props.showCoachSections ? (isVerifiedCoach ? "Verified Coach" : "Coach Access") : null,
    props.showNilPartnerSections ? (isVerifiedNilPartner ? "Verified Partner" : "Partner Access") : null
  ].filter((label): label is string => Boolean(label));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroEyebrow}>Account</Text>
          <Text style={styles.heroTitle}>
            {props.displayName.trim() || props.activeUser?.displayName || props.activeUser?.email || "Victory Lap User"}
          </Text>
          <Text style={styles.heroMeta}>
            {[props.activeUser?.email, props.homeCity.trim() || props.activeUser?.homeCity].filter(Boolean).join(" | ")}
          </Text>
        </View>
        <View style={styles.chipRow}>
          {roleLabels.map((label) => (
            <View key={label} style={styles.roleChip}>
              <Text style={styles.roleChipText}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.summaryGrid}>
          {props.showAthleteSections ? (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Verified PBs</Text>
              <Text style={styles.summaryValue}>{props.personalBests.length}</Text>
              <Text style={styles.summaryMeta}>marks on file</Text>
            </View>
          ) : null}
          {props.showAthleteSections ? (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Reports</Text>
              <Text style={styles.summaryValue}>{props.myContentReports.length}</Text>
              <Text style={styles.summaryMeta}>safety cases filed</Text>
            </View>
          ) : null}
          {props.showCoachSections ? (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Coach Status</Text>
              <Text style={styles.summaryValue}>
                {props.coachVerification ? props.coachVerification.status.toUpperCase() : "NONE"}
              </Text>
              <Text style={styles.summaryMeta}>
                {isVerifiedCoach ? "can review team marks" : "verification pending or not started"}
              </Text>
            </View>
          ) : null}
          {isVerifiedCoach ? (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>PB Reviews</Text>
              <Text style={styles.summaryValue}>{props.pendingPersonalBestReviews.length}</Text>
              <Text style={styles.summaryMeta}>awaiting coach action</Text>
            </View>
          ) : null}
        </View>
      </View>
      {props.activeUser ? (
        <SectionCard title="Edit Profile" subtitle="Update your public athlete identity and baseline training target.">
          <ProfileEditorCard
            disabled={props.isProfileSaving}
            displayName={props.displayName}
            email={props.activeUser.email}
            homeCity={props.homeCity}
            onChangeDisplayName={props.onChangeDisplayName}
            onChangeHomeCity={props.onChangeHomeCity}
            onToggleShareOnlineStatus={props.onToggleShareOnlineStatus}
            onChangeWeeklyMileageTarget={props.onChangeWeeklyMileageTarget}
            onSave={props.onSaveProfile}
            shareOnlineStatus={props.shareOnlineStatus}
            weeklyMileageTarget={props.weeklyMileageTarget}
          />
        </SectionCard>
      ) : null}
      {props.showAthleteSections ? (
        <SectionCard
          title="Performance"
          subtitle={isReleaseVariant ? undefined : "Verified marks and provider sync state that feed recruiting and assignments."}
        >
          <View style={styles.stack}>
            {props.personalBests.length ? (
              props.personalBests.map((personalBest) => (
                <View key={personalBest.id} style={styles.personalBestCard}>
                  <Text style={styles.personalBestEvent}>{personalBest.eventName}</Text>
                  <Text style={styles.personalBestMark}>{personalBest.mark}</Text>
                  <Text style={styles.meta}>
                    {personalBest.status.toUpperCase()}
                    {personalBest.verifiedByName ? ` | Verified by ${personalBest.verifiedByName}` : ""}
                  </Text>
                  {personalBest.season ? <Text style={styles.body}>{personalBest.season}</Text> : null}
                  {personalBest.sourceNote ? <Text style={styles.body}>{personalBest.sourceNote}</Text> : null}
                </View>
              ))
            ) : (
              <Text style={styles.body}>No personal bests submitted yet.</Text>
            )}
            <SectionCard
              title="Submit Personal Best"
              subtitle={isReleaseVariant ? undefined : "Add a mark with supporting evidence for review."}
            >
              <View style={styles.stack}>
                <TextInput
                  onChangeText={props.onChangePersonalBestEventName}
                  placeholder="Event name"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                  value={props.personalBestEventName}
                />
                <TextInput
                  onChangeText={props.onChangePersonalBestMark}
                  placeholder="Mark"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                  value={props.personalBestMark}
                />
                <TextInput
                  onChangeText={props.onChangePersonalBestSeason}
                  placeholder="Season"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                  value={props.personalBestSeason}
                />
                <TextInput
                  onChangeText={props.onChangePersonalBestSourceNote}
                  placeholder="Evidence or source note"
                  placeholderTextColor="#64748B"
                  style={[styles.input, styles.multilineInput]}
                  value={props.personalBestSourceNote}
                  multiline
                />
                <ActionButton
                  disabled={props.isPersonalBestSaving}
                  label={props.isPersonalBestSaving ? "Submitting..." : "Submit for Verification"}
                  onPress={props.onSubmitPersonalBest}
                />
              </View>
            </SectionCard>
            <ProviderStatusCard
              account={props.providerAccount ?? undefined}
              isSyncing={props.isSyncing}
              onConnect={props.onConnectStrava}
              onSync={props.onSyncStrava}
            />
          </View>
        </SectionCard>
      ) : null}
      {props.showCoachSections ? (
        <SectionCard
          title="Coach Verification"
          subtitle={isReleaseVariant ? undefined : "Verified coaches can publish standards and review athlete PBs."}
        >
          <Text style={styles.meta}>{formatVerificationLabel(props.coachVerification)}</Text>
          {props.coachVerification?.notes ? <Text style={styles.body}>{props.coachVerification.notes}</Text> : null}
          {!isVerifiedCoach ? (
            <View style={styles.stack}>
              <TextInput
                onChangeText={props.onChangeCoachOrganizationName}
                placeholder="Organization or team"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.coachOrganizationName}
              />
              <View style={styles.choiceRow}>
                <ActionButton
                  label={`Level: ${props.coachVerificationLevel === "college" ? "College" : "Pro"}`}
                  onPress={() => {
                    props.onChangeCoachVerificationLevel(
                      props.coachVerificationLevel === "college" ? "pro" : "college"
                    );
                  }}
                  tone="secondary"
                />
              </View>
              <TextInput
                onChangeText={props.onChangeCoachTitle}
                placeholder="Coaching title"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.coachTitle}
              />
              <TextInput
                multiline
                onChangeText={props.onChangeCoachVerificationNotes}
                placeholder="Proof details, directory links, or verification notes"
                placeholderTextColor="#64748B"
                style={[styles.input, styles.multilineInput]}
                value={props.coachVerificationNotes}
              />
              <ActionButton
                disabled={props.isCoachVerificationSaving}
                label={props.isCoachVerificationSaving ? "Submitting..." : "Request Verification"}
                onPress={props.onSubmitCoachVerificationRequest}
              />
            </View>
          ) : null}
        </SectionCard>
      ) : null}
      {props.showNilPartnerSections ? (
        <SectionCard
          title="Deal Partner Verification"
          subtitle={isReleaseVariant ? undefined : "Verified partners can publish NIL deals, review applications, and manage delivery."}
        >
          <Text style={styles.meta}>{formatNilVerificationLabel(props.nilPartnerVerification)}</Text>
          {props.nilPartnerVerification?.notes ? <Text style={styles.body}>{props.nilPartnerVerification.notes}</Text> : null}
          {!isVerifiedNilPartner ? (
            <View style={styles.stack}>
              <TextInput
                onChangeText={props.onChangeNilOrganizationName}
                placeholder="Organization name"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.nilOrganizationName}
              />
              <TextInput
                onChangeText={props.onChangeNilTitle}
                placeholder="Your role or title"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.nilTitle}
              />
              <TextInput
                onChangeText={props.onChangeNilWebsite}
                placeholder="Website"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.nilWebsite}
              />
              <TextInput
                multiline
                onChangeText={props.onChangeNilNotes}
                placeholder="Verification notes, public proof, or campaign context"
                placeholderTextColor="#64748B"
                style={[styles.input, styles.multilineInput]}
                value={props.nilNotes}
              />
              <ActionButton
                disabled={props.isNilPartnerVerificationSaving}
                label={props.isNilPartnerVerificationSaving ? "Submitting..." : "Request Deal Partner Verification"}
                onPress={props.onSubmitNilPartnerVerificationRequest}
              />
            </View>
          ) : (
            <Text style={styles.body}>Your deal partner account is verified. Use the NIL Deals tab to publish deals, review applicants, and manage delivery.</Text>
          )}
        </SectionCard>
      ) : null}
      {props.showAthleteSections ? (
        <SectionCard
          title="Safety Reports"
          subtitle={isReleaseVariant ? undefined : "Track moderation reports and outcomes."}
        >
          <View style={styles.stack}>
            {props.myContentReports.length ? (
              props.myContentReports.map((report) => (
                <View key={report.id} style={styles.reviewCard}>
                  <Text style={styles.reviewAthlete}>{report.targetType.replaceAll("_", " ")}</Text>
                  <Text style={styles.reviewMark}>{report.targetSummary}</Text>
                  <Text style={styles.meta}>Status: {report.status.replaceAll("_", " ").toUpperCase()}</Text>
                  <Text style={styles.body}>Reason: {report.reason}</Text>
                  {report.details ? <Text style={styles.body}>{report.details}</Text> : null}
                  {report.reviewedNotes ? <Text style={styles.body}>Support note: {report.reviewedNotes}</Text> : null}
                </View>
              ))
            ) : (
              <Text style={styles.body}>You have not submitted any moderation reports yet.</Text>
            )}
          </View>
        </SectionCard>
      ) : null}
      {isVerifiedCoach ? (
        <SectionCard
          title="Pending PB Reviews"
          subtitle={isReleaseVariant ? undefined : "Marks from your team ready for review."}
        >
          <View style={styles.stack}>
            {props.pendingPersonalBestReviews.length ? (
              props.pendingPersonalBestReviews.map((review) => (
                <View key={review.id} style={styles.reviewCard}>
                  <Text style={styles.reviewAthlete}>{review.athleteName}</Text>
                  <Text style={styles.reviewMark}>
                    {review.eventName} | {review.mark}
                  </Text>
                  {review.season ? <Text style={styles.body}>{review.season}</Text> : null}
                  {review.sourceNote ? <Text style={styles.body}>{review.sourceNote}</Text> : null}
                  <View style={styles.inlineActions}>
                    <ActionButton
                      disabled={props.reviewingPersonalBestId === review.id}
                      label={props.reviewingPersonalBestId === review.id ? "Working..." : "Verify"}
                      onPress={() => {
                        props.onReviewPersonalBest(review.id, "verified");
                      }}
                    />
                    <ActionButton
                      disabled={props.reviewingPersonalBestId === review.id}
                      label="Reject"
                      onPress={() => {
                        props.onReviewPersonalBest(review.id, "rejected");
                      }}
                      tone="secondary"
                    />
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.body}>No pending team PB reviews right now.</Text>
            )}
          </View>
        </SectionCard>
      ) : null}
      {showOperationalPanels ? <StatusPanel title="Notifications" body={props.notificationSummary} /> : null}
      {showOperationalPanels ? <SettingsCard apiBaseUrl={props.apiBaseUrl} activeUserId={props.activeUser?.id ?? null} /> : null}
      {showOperationalPanels && props.statusMessage.trim() ? <StatusPanel title="Status" body={props.statusMessage} /> : null}
      <SectionCard title="Session" subtitle="Use these account-level actions when you are done in the app.">
        <ActionButton label="Sign Out" onPress={props.onSignOut} tone="secondary" />
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  stack: { gap: 12 },
  choiceRow: { gap: 10 },
  heroCard: {
    backgroundColor: "#0F172A",
    borderColor: "#1D4ED8",
    borderRadius: 22,
    borderWidth: 1,
    gap: 14,
    padding: 18
  },
  heroHeader: {
    gap: 4
  },
  heroEyebrow: {
    color: "#7DD3FC",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase"
  },
  heroTitle: {
    color: "#F8FAFC",
    fontSize: 24,
    fontWeight: "800"
  },
  heroMeta: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 18
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  roleChip: {
    backgroundColor: "#111827",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  roleChipText: {
    color: "#E2E8F0",
    fontSize: 12,
    fontWeight: "700"
  },
  summaryGrid: {
    gap: 10
  },
  summaryCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  summaryLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  summaryValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800"
  },
  summaryMeta: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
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
