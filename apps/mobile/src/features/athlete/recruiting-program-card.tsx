import React, { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { RecruitingProgram, VerifiedPersonalBest } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

function getSortableLastName(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1].toLowerCase() : displayName.trim().toLowerCase();
}

function compareMembersByLastName(
  left: RecruitingProgram["members"][number],
  right: RecruitingProgram["members"][number]
): number {
  const lastNameComparison = getSortableLastName(left.displayName).localeCompare(getSortableLastName(right.displayName));
  if (lastNameComparison !== 0) {
    return lastNameComparison;
  }

  return left.displayName.localeCompare(right.displayName);
}

function normalizeEventName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function parseRunningMark(mark: string): number | null {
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

function getFitComparisons(program: RecruitingProgram, personalBests: VerifiedPersonalBest[]): Array<{
  eventName: string;
  athleteMark: string;
  targetMark: string;
  label: "On Pace" | "Close" | "Developing";
}> {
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
      let label: "On Pace" | "Close" | "Developing" = "Developing";
      if (deltaRatio <= 0.015) {
        label = "On Pace";
      } else if (deltaRatio <= 0.05) {
        label = "Close";
      }

      return {
        eventName: personalBest.eventName,
        athleteMark: personalBest.mark,
        targetMark,
        label
      };
    })
    .filter(
      (
        comparison
      ): comparison is {
        eventName: string;
        athleteMark: string;
        targetMark: string;
        label: "On Pace" | "Close" | "Developing";
      } => Boolean(comparison)
    )
    .slice(0, 4);
}

type RecruitingProgramCardProps = {
  program: RecruitingProgram;
  personalBests: VerifiedPersonalBest[];
  isCompareSelected: boolean;
  isReviewSubmitting: boolean;
  isClaimingProgram: boolean;
  canClaimProgram: boolean;
  claimingMemberId: string | null;
  savingMemberId: string | null;
  onToggleBookmark: () => void;
  onToggleCompare: () => void;
  onEditProgram: () => void;
  onClaimProgram: () => void;
  onSubmitReview: (input: { rating: number; body: string; anonymous?: boolean }) => void;
  onClaimMember: (memberId: string) => void;
  onSaveMemberProfile: (
    memberId: string,
    input: { favoriteMovie: string; favoriteAthlete: string; personalNote: string }
  ) => void;
  onStartConversation: (userId: string, displayName: string) => void;
  onReportReview: (reviewId: string) => void;
};

export function RecruitingProgramCard({
  program,
  personalBests,
  isCompareSelected,
  isReviewSubmitting,
  isClaimingProgram,
  canClaimProgram,
  claimingMemberId,
  savingMemberId,
  onToggleBookmark,
  onToggleCompare,
  onEditProgram,
  onClaimProgram,
  onSubmitReview,
  onClaimMember,
  onSaveMemberProfile,
  onStartConversation,
  onReportReview
}: RecruitingProgramCardProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<"overview" | "roster" | "standards" | "reviews">("overview");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewRating, setReviewRating] = useState(4);
  const [reviewAnonymous, setReviewAnonymous] = useState(true);
  const [introDraft, setIntroDraft] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberDrafts, setMemberDrafts] = useState<
    Record<string, { favoriteMovie: string; favoriteAthlete: string; personalNote: string }>
  >({});

  const currentMembers = useMemo(
    () => program.members.filter((member) => member.isCurrentMember).sort(compareMembersByLastName),
    [program.members]
  );
  const selectedMember = useMemo(
    () => currentMembers.find((member) => member.id === selectedMemberId) ?? null,
    [currentMembers, selectedMemberId]
  );
  const fitComparisons = useMemo(() => getFitComparisons(program, personalBests), [personalBests, program]);
  const coachContacts = useMemo(
    () =>
      (program.contacts.coaches?.length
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
          ]).filter((coach) => coach.label || coach.detail),
    [program.contacts.coachEmail, program.contacts.coachName, program.contacts.coaches]
  );

  async function handleComposeEmail(email: string, label: string): Promise<void> {
    const body = introDraft.trim()
      ? introDraft.trim()
      : `Hi ${label},\n\nI’m interested in learning more about ${program.schoolName} and how I might fit your program.\n\nThanks,\n`;
    const subject = `Victory Lap intro request | ${program.schoolName}`;
    await Linking.openURL(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  }

  async function handleOpenExternalUrl(url: string): Promise<void> {
    await Linking.openURL(url);
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.school}>{program.schoolName}</Text>
          <Text style={styles.meta}>
            {program.level.toUpperCase()} | {program.division.replaceAll("_", " ").toUpperCase()} | {program.city}, {program.state}
          </Text>
          <Text style={styles.verification}>
            {program.compareMetrics.sourceLabel}
            {program.compareMetrics.entryBandStatus === "verified"
              ? " | Verified entry bands"
              : program.compareMetrics.entryBandStatus === "estimated"
                ? " | Estimated entry bands"
                : " | Entry bands pending"}
            {program.providedByCoachName ? ` | ${program.providedByCoachName}` : ""}
            {program.providedByOrganization ? ` | ${program.providedByOrganization}` : ""}
          </Text>
        </View>
        <View style={styles.headerActions}>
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
          {program.editableByCoach ? <ActionButton label="Edit" onPress={onEditProgram} tone="secondary" /> : null}
        </View>
      </View>

      <Text style={styles.body}>{program.crossCountryFocus}</Text>
      <Text style={styles.body}>{program.cultureNote}</Text>
      <Text style={styles.body}>
        {program.compareMetrics.sourceLabel}
        {program.compareMetrics.freshmanEntryBand ? ` | Entry band ${program.compareMetrics.freshmanEntryBand}` : ""}
      </Text>
      <Text style={styles.body}>
        Completeness {program.compareMetrics.completenessScore}/100 | {program.compareMetrics.completenessTier}
        {program.compareMetrics.missingSignals.length
          ? ` | Missing ${program.compareMetrics.missingSignals.slice(0, 3).join(", ").replaceAll("_", " ")}`
          : ""}
      </Text>

      <View style={styles.tabRow}>
        {([
          { id: "overview", label: "Overview" },
          { id: "roster", label: "Roster" },
          { id: "standards", label: "Standards" },
          { id: "reviews", label: "Reviews" }
        ] as const).map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={[styles.tabChip, activeTab === tab.id ? styles.tabChipActive : null]}
          >
            <Text style={[styles.tabChipLabel, activeTab === tab.id ? styles.tabChipLabelActive : null]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "overview" ? (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Fit</Text>
            {fitComparisons.length ? (
              <View style={styles.fitList}>
                {fitComparisons.map((comparison) => (
                  <View key={`${program.id}-${comparison.eventName}`} style={styles.fitCard}>
                    <View style={styles.fitHeader}>
                      <Text style={styles.fitEvent}>{comparison.eventName}</Text>
                      <View
                        style={[
                          styles.fitBadge,
                          comparison.label === "On Pace"
                            ? styles.fitBadgeStrong
                            : comparison.label === "Close"
                              ? styles.fitBadgeClose
                              : styles.fitBadgeDeveloping
                        ]}
                      >
                        <Text style={styles.fitBadgeLabel}>{comparison.label}</Text>
                      </View>
                    </View>
                    <Text style={styles.sectionText}>You: {comparison.athleteMark}</Text>
                    <Text style={styles.sectionText}>Program target: {comparison.targetMark}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.sectionText}>
                Add verified personal bests for matching events to see how your marks line up here.
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reach Out</Text>
            <TextInput
              placeholder="Write a quick intro note for coaches or contacts"
              placeholderTextColor="#64748B"
              style={[styles.input, styles.multilineInput]}
              value={introDraft}
              multiline
              onChangeText={setIntroDraft}
            />
            <View style={styles.inlineActions}>
              {coachContacts
                .filter((coach) => coach.detail?.includes("@"))
                .map((coach) => (
                  <ActionButton
                    key={coach.id}
                    label={`Email ${coach.title ? coach.title : coach.label}`}
                    onPress={() => {
                      void handleComposeEmail(coach.detail!, coach.label);
                    }}
                    tone="secondary"
                  />
                ))}
              {program.contacts.admissionsEmail ? (
                <ActionButton
                  label="Email Admissions"
                  onPress={() => {
                    void handleComposeEmail(program.contacts.admissionsEmail!, "Admissions");
                  }}
                  tone="secondary"
                />
              ) : null}
              {program.contacts.admissionsUrl ? (
                <ActionButton
                  label="Open Admissions"
                  onPress={() => {
                    void handleOpenExternalUrl(program.contacts.admissionsUrl!);
                  }}
                  tone="secondary"
                />
              ) : null}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contacts</Text>
            {program.contacts.website ? <Text style={styles.sectionText}>Website: {program.contacts.website}</Text> : null}
            {program.contacts.admissionsEmail ? (
              <Text style={styles.sectionText}>Admissions: {program.contacts.admissionsEmail}</Text>
            ) : null}
            {program.contacts.admissionsUrl ? (
              <Text style={styles.sectionText}>Admissions page: {program.contacts.admissionsUrl}</Text>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Coaches</Text>
            {coachContacts.length ? (
              coachContacts.map((coach) => (
                <View key={coach.id} style={styles.coachCard}>
                  <Text style={styles.coachName}>{coach.label}</Text>
                  {coach.title ? <Text style={styles.coachTitle}>{coach.title}</Text> : null}
                  {coach.detail ? <Text style={styles.sectionText}>{coach.detail}</Text> : null}
                </View>
              ))
            ) : (
              <Text style={styles.sectionText}>No coach contact listed yet.</Text>
            )}
          </View>
        </>
      ) : null}

      {activeTab === "standards" ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Standards</Text>
          <Text style={styles.sectionText}>
            {program.standards.length
              ? program.standards.map((standard) => `${standard.eventName} ${standard.mark}`).join(" | ")
              : "No coach-supplied standards listed yet."}
          </Text>
          {program.estimatedBands.length ? (
            <View style={styles.bandList}>
              {program.estimatedBands.map((band) => (
                <Text key={`${program.id}-${band.eventName}`} style={styles.estimatedText}>
                  {band.eventName}: {band.topMark} to {band.floorMark} | median {band.medianMark} | {band.sampleSize} marks
                  {band.sourceEvents.length ? ` | ${band.sourceEvents.join(", ")}` : ""}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {activeTab === "roster" ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current team</Text>
        {selectedMember ? (
          <View style={styles.memberDetailCard}>
            <View style={styles.memberDetailHeader}>
              <ActionButton label="Back to Team" onPress={() => setSelectedMemberId(null)} tone="secondary" />
              <View style={styles.memberDetailCopy}>
                <Text style={styles.memberName}>{selectedMember.displayName}</Text>
                <Text style={styles.memberMeta}>
                  {[selectedMember.classYear, selectedMember.hometown, selectedMember.eventFocus].filter(Boolean).join(" | ")}
                </Text>
              </View>
            </View>
            <Text style={styles.sectionText}>{selectedMember.objectiveSummary}</Text>
            <View style={styles.memberFactGrid}>
              <View style={styles.memberFactCard}>
                <Text style={styles.memberFactLabel}>Year</Text>
                <Text style={styles.memberFactValue}>{selectedMember.classYear ?? "Current roster"}</Text>
              </View>
              <View style={styles.memberFactCard}>
                <Text style={styles.memberFactLabel}>Event Group</Text>
                <Text style={styles.memberFactValue}>{selectedMember.eventFocus || "Unspecified"}</Text>
              </View>
            </View>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Verified marks</Text>
              {selectedMember.marks.length ? (
                <View style={styles.markChipRow}>
                  {selectedMember.marks.map((mark) => (
                    <View key={mark.id} style={styles.markChip}>
                      <Text style={styles.markChipLabel}>{`${mark.eventName} ${mark.mark}`}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.sectionText}>No marks listed yet.</Text>
              )}
            </View>
            {selectedMember.favoriteMovie || selectedMember.favoriteAthlete || selectedMember.personalNote ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Off the track</Text>
                {selectedMember.favoriteMovie ? (
                  <Text style={styles.sectionText}>Favorite movie: {selectedMember.favoriteMovie}</Text>
                ) : null}
                {selectedMember.favoriteAthlete ? (
                  <Text style={styles.sectionText}>Favorite athlete: {selectedMember.favoriteAthlete}</Text>
                ) : null}
                {selectedMember.personalNote ? <Text style={styles.sectionText}>{selectedMember.personalNote}</Text> : null}
              </View>
            ) : null}
            <View style={styles.inlineActions}>
              {selectedMember.claimStatus === "unclaimed" ? (
                <ActionButton
                  label={claimingMemberId === selectedMember.id ? "Claiming..." : "Claim profile"}
                  onPress={() => onClaimMember(selectedMember.id)}
                  disabled={claimingMemberId === selectedMember.id}
                  tone="secondary"
                />
              ) : null}
              {selectedMember.claimStatus === "claimed" && selectedMember.claimedByUserId ? (
                <ActionButton
                  label="Message athlete"
                  onPress={() => onStartConversation(selectedMember.claimedByUserId!, selectedMember.displayName)}
                  tone="secondary"
                />
              ) : null}
            </View>
            {selectedMember.claimStatus === "claimed_by_you" ? (
              <View style={styles.memberEditor}>
                {(() => {
                  const memberDraft = memberDrafts[selectedMember.id] ?? {
                    favoriteMovie: selectedMember.favoriteMovie ?? "",
                    favoriteAthlete: selectedMember.favoriteAthlete ?? "",
                    personalNote: selectedMember.personalNote ?? ""
                  };

                  return (
                    <>
                      <TextInput
                        placeholder="Favorite movie"
                        placeholderTextColor="#64748B"
                        style={styles.input}
                        value={memberDraft.favoriteMovie}
                        onChangeText={(value) =>
                          setMemberDrafts((current) => ({
                            ...current,
                            [selectedMember.id]: { ...memberDraft, favoriteMovie: value }
                          }))
                        }
                      />
                      <TextInput
                        placeholder="Favorite athlete"
                        placeholderTextColor="#64748B"
                        style={styles.input}
                        value={memberDraft.favoriteAthlete}
                        onChangeText={(value) =>
                          setMemberDrafts((current) => ({
                            ...current,
                            [selectedMember.id]: { ...memberDraft, favoriteAthlete: value }
                          }))
                        }
                      />
                      <TextInput
                        placeholder="Personal note"
                        placeholderTextColor="#64748B"
                        style={[styles.input, styles.multilineInput]}
                        value={memberDraft.personalNote}
                        multiline
                        onChangeText={(value) =>
                          setMemberDrafts((current) => ({
                            ...current,
                            [selectedMember.id]: { ...memberDraft, personalNote: value }
                          }))
                        }
                      />
                      <ActionButton
                        label={savingMemberId === selectedMember.id ? "Saving..." : "Save profile"}
                        onPress={() => onSaveMemberProfile(selectedMember.id, memberDraft)}
                        disabled={savingMemberId === selectedMember.id}
                      />
                    </>
                  );
                })()}
              </View>
            ) : null}
          </View>
        ) : currentMembers.length ? (
          currentMembers.map((member) => {
            const memberDraft = memberDrafts[member.id] ?? {
              favoriteMovie: member.favoriteMovie ?? "",
              favoriteAthlete: member.favoriteAthlete ?? "",
              personalNote: member.personalNote ?? ""
            };
            const primaryMark = member.marks[0];

            return (
              <Pressable key={member.id} onPress={() => setSelectedMemberId(member.id)} style={styles.memberCard}>
                <View style={styles.memberHeader}>
                  <View style={styles.memberCopy}>
                    <Text style={styles.memberName}>{member.displayName}</Text>
                    <Text style={styles.memberMeta}>
                      {[member.classYear, member.hometown, member.eventFocus].filter(Boolean).join(" | ")}
                    </Text>
                    <Text numberOfLines={2} style={styles.sectionText}>
                      {member.objectiveSummary}
                    </Text>
                    {primaryMark ? <Text style={styles.sectionText}>{`${primaryMark.eventName} ${primaryMark.mark}`}</Text> : null}
                  </View>
                  <View style={styles.memberActions}>
                    <ActionButton label="Open" onPress={() => setSelectedMemberId(member.id)} tone="secondary" />
                    {member.claimStatus === "unclaimed" ? (
                      <ActionButton
                        label={claimingMemberId === member.id ? "Claiming..." : "Claim"}
                        onPress={() => onClaimMember(member.id)}
                        disabled={claimingMemberId === member.id}
                        tone="secondary"
                      />
                    ) : null}
                    {member.claimStatus === "claimed" && member.claimedByUserId ? (
                      <ActionButton
                        label="Message"
                        onPress={() => onStartConversation(member.claimedByUserId!, member.displayName)}
                        tone="secondary"
                      />
                    ) : null}
                  </View>
                </View>
                {member.claimStatus === "claimed_by_you" ? (
                  <View style={styles.memberEditor}>
                    <TextInput
                      placeholder="Favorite movie"
                      placeholderTextColor="#64748B"
                      style={styles.input}
                      value={memberDraft.favoriteMovie}
                      onChangeText={(value) =>
                        setMemberDrafts((current) => ({
                          ...current,
                          [member.id]: { ...memberDraft, favoriteMovie: value }
                        }))
                      }
                    />
                    <TextInput
                      placeholder="Favorite athlete"
                      placeholderTextColor="#64748B"
                      style={styles.input}
                      value={memberDraft.favoriteAthlete}
                      onChangeText={(value) =>
                        setMemberDrafts((current) => ({
                          ...current,
                          [member.id]: { ...memberDraft, favoriteAthlete: value }
                        }))
                      }
                    />
                    <TextInput
                      placeholder="Personal note"
                      placeholderTextColor="#64748B"
                      style={[styles.input, styles.multilineInput]}
                      value={memberDraft.personalNote}
                      multiline
                      onChangeText={(value) =>
                        setMemberDrafts((current) => ({
                          ...current,
                          [member.id]: { ...memberDraft, personalNote: value }
                        }))
                      }
                    />
                    <ActionButton
                      label={savingMemberId === member.id ? "Saving..." : "Save profile"}
                      onPress={() => onSaveMemberProfile(member.id, memberDraft)}
                      disabled={savingMemberId === member.id}
                    />
                  </View>
                ) : member.claimStatus === "claimed" ? (
                  <Text style={styles.claimedText}>Claimed by {member.claimedByName ?? "an athlete on Victory Lap"}.</Text>
                ) : (
                  <Text style={styles.claimedText}>Unclaimed roster profile.</Text>
                )}
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.sectionText}>No roster data listed yet.</Text>
        )}
        </View>
      ) : null}

      {activeTab === "reviews" ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Athlete reviews</Text>
        {program.reviews.length ? (
          program.reviews.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewLabel}>
                  {`Rating ${review.rating}/5`} {review.authorLabel}
                  {review.verifiedClaim ? " | Verified roster claim" : ""}
                </Text>
                {!review.isAuthoredByCurrentUser ? (
                  <Pressable onPress={() => onReportReview(review.id)}>
                    <Text style={styles.reportLink}>Report</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={styles.sectionText}>{review.body}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.sectionText}>No reviews yet.</Text>
        )}
        <View style={styles.reviewComposer}>
          <Text style={styles.sectionTitle}>Add review</Text>
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((rating) => (
              <Pressable
                key={rating}
                onPress={() => setReviewRating(rating)}
                style={[styles.ratingChip, reviewRating === rating ? styles.ratingChipActive : null]}
              >
                <Text style={styles.ratingChipLabel}>{rating}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setReviewAnonymous((current) => !current)}
              style={[styles.ratingChip, reviewAnonymous ? styles.ratingChipActive : null]}
            >
              <Text style={styles.ratingChipLabel}>{reviewAnonymous ? "Anonymous" : "Named"}</Text>
            </Pressable>
          </View>
          <TextInput
            placeholder="What should another athlete know about this program?"
            placeholderTextColor="#64748B"
            style={[styles.input, styles.multilineInput]}
            value={reviewBody}
            multiline
            onChangeText={setReviewBody}
          />
          <ActionButton
            label={isReviewSubmitting ? "Posting..." : "Post review"}
            onPress={() => {
              onSubmitReview({
                rating: reviewRating,
                body: reviewBody.trim(),
                anonymous: reviewAnonymous
              });
              setReviewBody("");
            }}
            disabled={isReviewSubmitting || !reviewBody.trim()}
          />
        </View>
        </View>
      ) : null}
    </View>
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
