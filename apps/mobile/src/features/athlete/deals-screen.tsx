import React from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type {
  BrandDealApplicationReview,
  BrandDealOpportunity,
  NilPartnerVerification
} from "@victorylap/domain";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";

type DealsScreenProps = {
  coachModeEnabled: boolean;
  opportunities: BrandDealOpportunity[];
  dealPitches: Record<string, string>;
  dealProofNotes: Record<string, string>;
  applyingDealId: string | null;
  respondingApplicationId: string | null;
  proofSubmittingApplicationId: string | null;
  nilPartnerVerification: NilPartnerVerification | null;
  organizerApplications: BrandDealApplicationReview[];
  coachNilOversight: Array<{
    athleteName: string;
    groupLabels: string[];
    opportunityTitle: string;
    brandName: string;
    involvementStatus: string;
  }>;
  reviewingApplicationId: string | null;
  organizerBrandName: string;
  organizerCampaignTitle: string;
  organizerDealSummary: string;
  organizerDealCompensation: string;
  organizerDealDeliverables: string;
  organizerDealLocationType: string;
  organizerDealSportFocus: string;
  organizerDealAcceptedRoles: string;
  organizerDealComplianceNotes: string;
  organizerDealTermsVersion: string;
  organizerDealDisclosureRequired: boolean;
  organizerDealDeadline: string;
  isOrganizerDealSaving: boolean;
  reportDetails: string;
  reportingTargetId: string | null;
  onChangeDealPitch: (opportunityId: string, value: string) => void;
  onChangeDealProofNote: (opportunityId: string, value: string) => void;
  onApply: (opportunityId: string) => void;
  onRespondToApplication: (applicationId: string, status: "accepted" | "declined" | "withdrawn") => void;
  onSubmitDealProof: (opportunityId: string, applicationId: string) => void;
  onChangeOrganizerBrandName: (value: string) => void;
  onChangeOrganizerCampaignTitle: (value: string) => void;
  onChangeOrganizerDealSummary: (value: string) => void;
  onChangeOrganizerDealCompensation: (value: string) => void;
  onChangeOrganizerDealDeliverables: (value: string) => void;
  onChangeOrganizerDealLocationType: (value: string) => void;
  onChangeOrganizerDealSportFocus: (value: string) => void;
  onChangeOrganizerDealAcceptedRoles: (value: string) => void;
  onChangeOrganizerDealComplianceNotes: (value: string) => void;
  onChangeOrganizerDealTermsVersion: (value: string) => void;
  onToggleOrganizerDealDisclosureRequired: () => void;
  onChangeOrganizerDealDeadline: (value: string) => void;
  onChangeReportDetails: (value: string) => void;
  onCreateOrganizerOpportunity: () => void;
  onReviewApplication: (
    applicationId: string,
    status: "in_review" | "offered" | "delivering" | "completed" | "paid" | "declined"
  ) => void;
  onOpenApplicationConversation: (applicationId: string) => void;
  onReportApplication: (applicationId: string) => void;
};

function formatLabel(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDeadline(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatNilVerificationLabel(verification: NilPartnerVerification | null): string {
  if (!verification) {
    return "No deal partner verification on file";
  }

  return `${verification.status.toUpperCase()} | ${verification.title} at ${verification.organizationName}`;
}

function renderOpportunityStatus(opportunity: BrandDealOpportunity): string {
  if (!opportunity.applicationStatus) {
    return "Not applied";
  }

  return formatLabel(opportunity.applicationStatus);
}

export function DealsScreen(props: DealsScreenProps): React.JSX.Element {
  const openCount = props.opportunities.filter((opportunity) => opportunity.status === "open").length;
  const isVerifiedPartner = props.nilPartnerVerification?.status === "verified";

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>NIL Deals</Text>
      <StatusPanel
        title="Verified Deal Marketplace"
        body={`Victory Lap currently has ${openCount} open NIL deals for athletes building toward the next level.`}
      />
      <StatusPanel
        title="Compliance"
        body="NIL deals in Victory Lap should follow school, conference, league, and applicable state rules. Offers should not be used as pay-for-play or recruiting inducements, and disclosure may be required before acceptance or payment."
      />
      {props.coachModeEnabled ? (
        <SectionCard
          title="Coach Oversight"
          subtitle="Coach access is read-only here. You can monitor athlete involvement and flag issues without taking over the deal."
        >
          <View style={styles.stack}>
            {props.coachNilOversight.length ? (
              props.coachNilOversight.map((entry, index) => (
                <View key={`${entry.athleteName}-${index}`} style={styles.applicationCard}>
                  <Text style={styles.reviewName}>{entry.athleteName}</Text>
                  <Text style={styles.metaLine}>{entry.groupLabels.length ? entry.groupLabels.join(", ") : "No groups"}</Text>
                  <Text style={styles.reviewTitle}>
                    {entry.brandName} | {entry.opportunityTitle}
                  </Text>
                  <Text style={styles.metaLine}>Deal status: {formatLabel(entry.involvementStatus)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.body}>No athlete NIL activity is visible for this team yet.</Text>
            )}
          </View>
        </SectionCard>
      ) : null}
      {!props.coachModeEnabled ? (
        <SectionCard
          title="Verified Deal Partner Workspace"
          subtitle="Verified partners can post deals, review applicants, continue the conversation in chat, and close out proof and payment."
        >
          <View style={styles.stack}>
            <Text style={styles.metaLine}>{formatNilVerificationLabel(props.nilPartnerVerification)}</Text>
            {isVerifiedPartner ? (
              <>
                <TextInput
                  value={props.organizerBrandName}
                  onChangeText={props.onChangeOrganizerBrandName}
                  placeholder="Brand or collective"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerCampaignTitle}
                  onChangeText={props.onChangeOrganizerCampaignTitle}
                  placeholder="Deal title"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealCompensation}
                  onChangeText={props.onChangeOrganizerDealCompensation}
                  placeholder="Compensation"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealLocationType}
                  onChangeText={props.onChangeOrganizerDealLocationType}
                  placeholder="Remote, hybrid, in-person, etc."
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealSportFocus}
                  onChangeText={props.onChangeOrganizerDealSportFocus}
                  placeholder="Sport focus"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealAcceptedRoles}
                  onChangeText={props.onChangeOrganizerDealAcceptedRoles}
                  placeholder="Accepted roles, comma separated"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealTermsVersion}
                  onChangeText={props.onChangeOrganizerDealTermsVersion}
                  placeholder="Terms version"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <ActionButton
                  label={`Disclosure Required: ${props.organizerDealDisclosureRequired ? "Yes" : "No"}`}
                  onPress={props.onToggleOrganizerDealDisclosureRequired}
                  tone="secondary"
                />
                <TextInput
                  value={props.organizerDealDeadline}
                  onChangeText={props.onChangeOrganizerDealDeadline}
                  placeholder="Application deadline (ISO format)"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={props.organizerDealSummary}
                  onChangeText={props.onChangeOrganizerDealSummary}
                  placeholder="Deal summary"
                  placeholderTextColor="#64748B"
                  multiline
                  style={[styles.input, styles.multilineInput]}
                />
                <TextInput
                  value={props.organizerDealDeliverables}
                  onChangeText={props.onChangeOrganizerDealDeliverables}
                  placeholder="Deliverables"
                  placeholderTextColor="#64748B"
                  multiline
                  style={[styles.input, styles.multilineInput]}
                />
                <TextInput
                  value={props.organizerDealComplianceNotes}
                  onChangeText={props.onChangeOrganizerDealComplianceNotes}
                  placeholder="Disclosure, school approval, or compliance notes"
                  placeholderTextColor="#64748B"
                  multiline
                  style={[styles.input, styles.multilineInput]}
                />
                <ActionButton
                  disabled={props.isOrganizerDealSaving}
                  label={props.isOrganizerDealSaving ? "Publishing..." : "Publish Verified Deal"}
                  onPress={props.onCreateOrganizerOpportunity}
                />
              </>
            ) : (
              <Text style={styles.body}>
                Request deal partner verification from the Profile tab before posting deals or reviewing applicants.
              </Text>
            )}
          </View>
        </SectionCard>
      ) : null}
      <SectionCard
        title="Moderation Note"
        subtitle="Optional note that will be attached to the next NIL application report."
      >
        <TextInput
          value={props.reportDetails}
          onChangeText={props.onChangeReportDetails}
          placeholder="Why should support review this NIL application or thread?"
          placeholderTextColor="#64748B"
          style={styles.input}
        />
      </SectionCard>
      {isVerifiedPartner && !props.coachModeEnabled ? (
        <SectionCard
          title="Deal Applications"
          subtitle="Review athletes, move deals through the lifecycle, and keep the conversation active in chat."
        >
          <View style={styles.stack}>
            {props.organizerApplications.length ? (
              props.organizerApplications.map((application) => (
                <View key={application.id} style={styles.applicationCard}>
                  <Text style={styles.reviewName}>{application.applicantName}</Text>
                  <Text style={styles.metaLine}>{application.applicantEmail}</Text>
                  <Text style={styles.reviewTitle}>
                    {application.brandName} | {application.opportunityTitle}
                  </Text>
                  <Text style={styles.metaLine}>
                    Status: {formatLabel(application.status)} | Compliance: {formatLabel(application.complianceStatus)}
                  </Text>
                  <Text style={styles.metaLine}>Payment: {formatLabel(application.paymentStatus)}</Text>
                  {application.offerTermsVersion ? (
                    <Text style={styles.metaLine}>Terms: {application.offerTermsVersion}</Text>
                  ) : null}
                  {application.statusNotes ? <Text style={styles.body}>{application.statusNotes}</Text> : null}
                  <Text style={styles.body}>{application.pitch}</Text>
                  {application.deliverableProofNote ? (
                    <View style={styles.metaBlock}>
                      <Text style={styles.metaLabel}>Proof</Text>
                      <Text style={styles.metaValue}>{application.deliverableProofNote}</Text>
                      {application.deliverableProofFileName ? (
                        <Text style={styles.metaLine}>{application.deliverableProofFileName}</Text>
                      ) : null}
                    </View>
                  ) : null}
                  <View style={styles.inlineActions}>
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Open Chat"
                      onPress={() => {
                        props.onOpenApplicationConversation(application.id);
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label={props.reviewingApplicationId === application.id ? "Working..." : "In Review"}
                      onPress={() => {
                        props.onReviewApplication(application.id, "in_review");
                      }}
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Offer"
                      onPress={() => {
                        props.onReviewApplication(application.id, "offered");
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Delivering"
                      onPress={() => {
                        props.onReviewApplication(application.id, "delivering");
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Complete"
                      onPress={() => {
                        props.onReviewApplication(application.id, "completed");
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Paid"
                      onPress={() => {
                        props.onReviewApplication(application.id, "paid");
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reviewingApplicationId === application.id}
                      label="Decline"
                      onPress={() => {
                        props.onReviewApplication(application.id, "declined");
                      }}
                      tone="secondary"
                    />
                    <ActionButton
                      disabled={props.reportingTargetId === application.id}
                      label={props.reportingTargetId === application.id ? "Reporting..." : "Report"}
                      onPress={() => {
                        props.onReportApplication(application.id);
                      }}
                      tone="secondary"
                    />
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.body}>No athlete applications have arrived for your verified deals yet.</Text>
            )}
          </View>
        </SectionCard>
      ) : null}
      {props.opportunities.length ? (
        props.opportunities.map((opportunity) => {
          const pitch = props.dealPitches[opportunity.id] ?? "";
          const proofNote = props.dealProofNotes[opportunity.id] ?? "";
          const isClosed = opportunity.status === "closed";
          const isApplying = props.applyingDealId === opportunity.id;
          const canSubmitProof = ["accepted", "delivering", "proof_submitted", "completed"].includes(
            opportunity.applicationStatus ?? ""
          );

          return (
            <SectionCard
              key={opportunity.id}
              title={`${opportunity.brandName} | ${opportunity.campaignTitle}`}
              subtitle={`${opportunity.verifiedOrganization ?? "Verified deal partner"} | ${renderOpportunityStatus(opportunity)}`}
            >
              <View style={styles.stack}>
                <Text style={styles.body}>{opportunity.summary}</Text>
                <View style={styles.metaBlock}>
                  <Text style={styles.metaLabel}>Compensation</Text>
                  <Text style={styles.metaValue}>{opportunity.compensation}</Text>
                </View>
                <View style={styles.metaBlock}>
                  <Text style={styles.metaLabel}>Deliverables</Text>
                  <Text style={styles.metaValue}>{opportunity.deliverables}</Text>
                </View>
                <View style={styles.inlineMeta}>
                  <View style={styles.inlineMetaCard}>
                    <Text style={styles.metaLabel}>Focus</Text>
                    <Text style={styles.inlineMetaValue}>{opportunity.sportFocus}</Text>
                  </View>
                  <View style={styles.inlineMetaCard}>
                    <Text style={styles.metaLabel}>Accepted Roles</Text>
                    <Text style={styles.inlineMetaValue}>
                      {opportunity.acceptedRoles.length ? opportunity.acceptedRoles.join(", ") : "Open to all"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.metaLine}>
                  Compliance: {formatLabel(opportunity.complianceStatus)}
                  {opportunity.disclosureRequired ? " | Disclosure required" : ""}
                </Text>
                {opportunity.termsVersion ? <Text style={styles.metaLine}>Terms: {opportunity.termsVersion}</Text> : null}
                {opportunity.complianceNotes ? <Text style={styles.body}>{opportunity.complianceNotes}</Text> : null}
                <Text style={styles.deadline}>Apply by {formatDeadline(opportunity.applicationDeadline)}</Text>
                {!isClosed && !props.coachModeEnabled ? (
                  <>
                    {opportunity.applicationId ? (
                      <ActionButton
                        label="Open Deal Chat"
                        onPress={() => {
                          props.onOpenApplicationConversation(opportunity.applicationId!);
                        }}
                        tone="secondary"
                      />
                    ) : null}
                    {opportunity.applicationStatus === "offered" && opportunity.applicationId ? (
                      <View style={styles.inlineActions}>
                        <ActionButton
                          disabled={props.respondingApplicationId === opportunity.applicationId}
                          label={props.respondingApplicationId === opportunity.applicationId ? "Working..." : "Accept Offer"}
                          onPress={() => {
                            props.onRespondToApplication(opportunity.applicationId!, "accepted");
                          }}
                        />
                        <ActionButton
                          disabled={props.respondingApplicationId === opportunity.applicationId}
                          label="Decline Offer"
                          onPress={() => {
                            props.onRespondToApplication(opportunity.applicationId!, "declined");
                          }}
                          tone="secondary"
                        />
                      </View>
                    ) : null}
                    {["submitted", "in_review"].includes(opportunity.applicationStatus ?? "") && opportunity.applicationId ? (
                      <ActionButton
                        disabled={props.respondingApplicationId === opportunity.applicationId}
                        label="Withdraw Application"
                        onPress={() => {
                          props.onRespondToApplication(opportunity.applicationId!, "withdrawn");
                        }}
                        tone="secondary"
                      />
                    ) : null}
                    {canSubmitProof && opportunity.applicationId ? (
                      <>
                        <TextInput
                          value={proofNote}
                          onChangeText={(value) => {
                            props.onChangeDealProofNote(opportunity.id, value);
                          }}
                          placeholder="Proof note, recap, or asset summary"
                          placeholderTextColor="#64748B"
                          multiline
                          style={[styles.input, styles.multilineInput]}
                        />
                        <ActionButton
                          disabled={props.proofSubmittingApplicationId === opportunity.applicationId}
                          label={
                            props.proofSubmittingApplicationId === opportunity.applicationId
                              ? "Submitting..."
                              : opportunity.applicationStatus === "proof_submitted"
                                ? "Update Proof"
                                : "Submit Proof"
                          }
                          onPress={() => {
                            props.onSubmitDealProof(opportunity.id, opportunity.applicationId!);
                          }}
                        />
                      </>
                    ) : null}
                    {!opportunity.applicationId ||
                    ["submitted", "in_review"].includes(opportunity.applicationStatus ?? "") ? (
                      <>
                        <TextInput
                          value={pitch}
                          onChangeText={(value) => {
                            props.onChangeDealPitch(opportunity.id, value);
                          }}
                          placeholder="Why are you a fit for this deal?"
                          placeholderTextColor="#64748B"
                          multiline
                          style={[styles.input, styles.multilineInput]}
                        />
                        <ActionButton
                          disabled={isApplying}
                          label={
                            isApplying
                              ? "Submitting..."
                              : opportunity.applicationId
                                ? "Update Application"
                                : "Apply Now"
                          }
                          onPress={() => {
                            props.onApply(opportunity.id);
                          }}
                        />
                      </>
                    ) : null}
                    {opportunity.applicationPaymentStatus ? (
                      <Text style={styles.metaLine}>Payment: {formatLabel(opportunity.applicationPaymentStatus)}</Text>
                    ) : null}
                    {opportunity.applicationStatusNotes ? (
                      <Text style={styles.body}>{opportunity.applicationStatusNotes}</Text>
                    ) : null}
                    {opportunity.applicationDeliverableProofNote ? (
                      <Text style={styles.body}>Latest proof: {opportunity.applicationDeliverableProofNote}</Text>
                    ) : null}
                  </>
                ) : props.coachModeEnabled ? (
                  <StatusPanel
                    title="Coach View"
                    body="Coach mode can monitor athlete involvement, but deal applications and approvals stay read-only here."
                  />
                ) : (
                  <StatusPanel
                    title="Closed"
                    body="This NIL deal is no longer accepting applications, but the lifecycle stays visible for reference."
                  />
                )}
              </View>
            </SectionCard>
          );
        })
      ) : (
        <StatusPanel
          title="No NIL deals yet"
          body="Verified deal partners can publish opportunities once they are approved."
        />
      )}
    </ScrollView>
  );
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
