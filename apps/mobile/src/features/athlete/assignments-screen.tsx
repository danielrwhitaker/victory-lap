import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import type { CoachAssignment, NormalizedActivity } from "@victorylap/domain";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { LoadingSkeleton } from "../home/loading-skeleton";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";

type CoachDisciplineRole = "mid_distance" | "long_distance" | "cross_country" | "sprinter";

type UploadDraftSummary = {
  name: string;
  mimeType?: string;
  sizeBytes?: number;
};

type CoachGroupSummary = {
  id: string;
  name: string;
  label: string;
};

type CoachRosterViewMember = {
  userId: string;
  displayName: string;
  homeCity: string;
  membershipRole: "owner" | "member";
  discipline: CoachDisciplineRole;
  groupIds: string[];
  groupLabels: string[];
};

type PreviewCoachAssignmentPlan = {
  id: string;
  title: string;
  description: string;
  dueAt: string;
  type: CoachAssignment["type"];
  kind: CoachAssignment["kind"];
  targetLabels: string[];
  recipientCount: number;
  completedAthleteNames: string[];
  submissionSummaries: Array<{
    athleteId: string;
    athleteName: string;
    status: "assigned" | "in_progress" | "submitted" | "reviewed";
    submittedAt?: string;
    reviewedAt?: string;
    coachReviewNote?: string;
  }>;
  externalUrl?: string;
};

type CoachAssignmentListFilter = "all" | "pending" | "review" | "reviewed";
type AthleteAssignmentListFilter = "all" | "todo" | "submitted" | "reviewed";

type CoachAssignmentTargetSelection = {
  selectedAll: boolean;
  selectedGroupIds: string[];
  selectedMemberIds: string[];
};

type AssignmentsScreenProps = {
  assignments: CoachAssignment[];
  isLoading: boolean;
  assignmentNotes: Record<string, string>;
  assignmentUploadDrafts: Record<string, UploadDraftSummary | undefined>;
  submittingAssignmentId: string | null;
  onChangeNotes: (assignmentId: string, value: string) => void;
  onPickDocument: (assignmentId: string) => void;
  onPickMedia: (assignmentId: string) => void;
  onClearUpload: (assignmentId: string) => void;
  onSubmit: (assignmentId: string) => void;
  onAddActivity: (assignmentId: string, activityId: string) => void;
  onRemoveActivity: (assignmentId: string, activityId: string) => void;
  onBrowseTeams: () => void;
  coachModeEnabled: boolean;
  isCoachComposerOpen: boolean;
  coachRosterMembers: CoachRosterViewMember[];
  filteredCoachRosterMembers: CoachRosterViewMember[];
  coachGroups: CoachGroupSummary[];
  coachAssignmentTargetSelection: CoachAssignmentTargetSelection;
  coachAssignmentExpandedSections: {
    groups: boolean;
    members: boolean;
  };
  coachAssignmentTitle: string;
  coachAssignmentDescription: string;
  coachAssignmentDueAt: string;
  coachAssignmentType: CoachAssignment["type"];
  coachAssignmentKind: CoachAssignment["kind"];
  coachAssignmentExternalUrl: string;
  coachPreviewAssignments: PreviewCoachAssignmentPlan[];
  routeSelection?: {
    athleteAssignmentId?: string | null;
    coachAssignmentId?: string | null;
    requestKey: number;
  } | null;
  onToggleCoachAssignmentAll: () => void;
  onToggleCoachAssignmentGroup: (groupId: string) => void;
  onToggleCoachAssignmentMember: (userId: string) => void;
  onToggleCoachAssignmentExpandedSection: (section: "groups" | "members") => void;
  onOpenCoachAssignmentTargets: () => void;
  onChangeCoachAssignmentTitle: (value: string) => void;
  onChangeCoachAssignmentDescription: (value: string) => void;
  onChangeCoachAssignmentDueAt: (value: string) => void;
  onCycleCoachAssignmentType: () => void;
  onCycleCoachAssignmentKind: () => void;
  onChangeCoachAssignmentExternalUrl: (value: string) => void;
  onCreateCoachAssignment: () => void;
  onReviewCoachSubmission: (assignmentId: string, athleteId: string, athleteName: string, coachReviewNote?: string) => void;
  onBulkReviewCoachSubmissions: (
    assignmentId: string,
    submissions: Array<{ athleteId: string; athleteName: string }>,
    coachReviewNote?: string
  ) => void;
  onOpenCoachAthlete: (athleteId: string) => void;
};

function formatDueAt(value: string): string {
  return new Date(value).toLocaleString();
}

function formatDistance(distanceMeters: number): string {
  return `${(distanceMeters / 1609.34).toFixed(2)} mi`;
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return hours > 0 ? `${hours}h ${remainingMinutes}m` : `${minutes} min`;
}

function formatPace(secondsPerKm: number): string {
  const secondsPerMile = secondsPerKm * 1.60934;
  const minutes = Math.floor(secondsPerMile / 60);
  const seconds = Math.round(secondsPerMile % 60)
    .toString()
    .padStart(2, "0");

  return `${minutes}:${seconds}/mi`;
}

function formatActivityMeta(activity: NormalizedActivity): string {
  return [formatDistance(activity.distanceMeters), formatDuration(activity.movingTimeSeconds), formatPace(activity.averagePaceSecondsPerKm)].join(" | ");
}

function formatDraftMeta(upload?: UploadDraftSummary): string | null {
  if (!upload) {
    return null;
  }

  const pieces = [upload.mimeType, upload.sizeBytes ? `${Math.round(upload.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
  return pieces.length ? pieces.join(" | ") : null;
}

function formatReviewTimestamp(reviewedAt?: string): string | null {
  if (!reviewedAt) {
    return null;
  }

  return `Reviewed ${new Date(reviewedAt).toLocaleString()}`;
}

function getCoachSubmissionGroups(assignment: PreviewCoachAssignmentPlan): {
  awaitingAthletes: PreviewCoachAssignmentPlan["submissionSummaries"];
  awaitingReview: PreviewCoachAssignmentPlan["submissionSummaries"];
  reviewed: PreviewCoachAssignmentPlan["submissionSummaries"];
} {
  return {
    awaitingAthletes: assignment.submissionSummaries.filter(
      (submission) => submission.status === "assigned" || submission.status === "in_progress"
    ),
    awaitingReview: assignment.submissionSummaries.filter((submission) => submission.status === "submitted"),
    reviewed: assignment.submissionSummaries.filter((submission) => submission.status === "reviewed")
  };
}

function matchesCoachAssignmentFilter(
  assignment: PreviewCoachAssignmentPlan,
  filter: CoachAssignmentListFilter
): boolean {
  if (filter === "all") {
    return true;
  }

  const submissionGroups = getCoachSubmissionGroups(assignment);
  if (filter === "pending") {
    return submissionGroups.awaitingAthletes.length > 0;
  }

  if (filter === "review") {
    return submissionGroups.awaitingReview.length > 0;
  }

  return submissionGroups.awaitingAthletes.length === 0 &&
    submissionGroups.awaitingReview.length === 0 &&
    submissionGroups.reviewed.length > 0;
}

function matchesAthleteAssignmentFilter(
  assignment: CoachAssignment,
  filter: AthleteAssignmentListFilter
): boolean {
  if (filter === "all") {
    return true;
  }

  if (filter === "todo") {
    return assignment.status === "assigned" || assignment.status === "in_progress";
  }

  if (filter === "submitted") {
    return assignment.status === "submitted";
  }

  return assignment.status === "reviewed";
}

function getAthleteAssignmentPrimaryActionLabel(assignment: CoachAssignment): string {
  if (assignment.status === "reviewed") {
    return "View Review";
  }

  if (assignment.status === "submitted") {
    return "View Submission";
  }

  return "Continue Assignment";
}

function formatCoachSelectionSummary(
  selection: CoachAssignmentTargetSelection,
  groups: CoachGroupSummary[],
  members: CoachRosterViewMember[]
): string {
  if (selection.selectedAll) {
    return "Entire Team";
  }

  const groupLabels = selection.selectedGroupIds
    .map((groupId) => groups.find((group) => group.id === groupId)?.label)
    .filter((label): label is string => Boolean(label));
  const memberNames = selection.selectedMemberIds
    .map((memberId) => members.find((member) => member.userId === memberId)?.displayName)
    .filter((label): label is string => Boolean(label));

  return [...groupLabels, ...memberNames].join(", ") || "No recipients selected";
}

function SwipeToRemoveRow({
  children,
  onRemove
}: {
  children: React.ReactNode;
  onRemove: () => void;
}): React.JSX.Element {
  const translateX = useRef(new Animated.Value(0)).current;
  const opened = useRef(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderMove: (_, gestureState) => {
          translateX.setValue(Math.min(0, Math.max(-88, gestureState.dx)));
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldOpen = gestureState.dx < -52 || (opened.current && gestureState.dx < 12);
          opened.current = shouldOpen;
          Animated.spring(translateX, {
            toValue: shouldOpen ? -88 : 0,
            useNativeDriver: true,
            bounciness: 0
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: opened.current ? -88 : 0,
            useNativeDriver: true,
            bounciness: 0
          }).start();
        }
      }),
    [translateX]
  );

  return (
    <View style={styles.swipeShell}>
      <Pressable accessibilityRole="button" onPress={onRemove} style={styles.removeAction}>
        <Text style={styles.removeActionText}>Remove</Text>
      </Pressable>
      <Animated.View {...panResponder.panHandlers} style={[styles.swipeCard, { transform: [{ translateX }] }]}>
        {children}
      </Animated.View>
    </View>
  );
}

function TrainingActivityRow({ activity }: { activity: NormalizedActivity }): React.JSX.Element {
  return (
    <View style={styles.activityCard}>
      <Text style={styles.activityTitle}>{activity.title}</Text>
      <Text style={styles.activityMeta}>{formatActivityMeta(activity)}</Text>
      <Text style={styles.activityTime}>{new Date(activity.startedAt).toLocaleTimeString()}</Text>
    </View>
  );
}

function CoachComposer(props: Pick<
  AssignmentsScreenProps,
  | "coachRosterMembers"
  | "coachGroups"
  | "coachAssignmentTargetSelection"
  | "coachAssignmentExpandedSections"
  | "coachAssignmentTitle"
  | "coachAssignmentDescription"
  | "coachAssignmentDueAt"
  | "coachAssignmentType"
  | "coachAssignmentKind"
  | "coachAssignmentExternalUrl"
  | "onToggleCoachAssignmentAll"
  | "onToggleCoachAssignmentGroup"
  | "onToggleCoachAssignmentMember"
  | "onToggleCoachAssignmentExpandedSection"
  | "onOpenCoachAssignmentTargets"
  | "onChangeCoachAssignmentTitle"
  | "onChangeCoachAssignmentDescription"
  | "onChangeCoachAssignmentDueAt"
  | "onCycleCoachAssignmentType"
  | "onCycleCoachAssignmentKind"
  | "onChangeCoachAssignmentExternalUrl"
  | "onCreateCoachAssignment"
>): React.JSX.Element {
  return (
    <SectionCard
      title="Create Assignment"
      subtitle="Build the assignment, then use the same select-all, group, and athlete targeting flow."
    >
      <View style={styles.stack}>
        <Text style={styles.helperText}>
          {formatCoachSelectionSummary(props.coachAssignmentTargetSelection, props.coachGroups, props.coachRosterMembers)}
        </Text>
        <TextInput
          value={props.coachAssignmentTitle}
          onChangeText={props.onChangeCoachAssignmentTitle}
          placeholder="Assignment title"
          placeholderTextColor="#64748B"
          style={styles.input}
        />
        <TextInput
          value={props.coachAssignmentDescription}
          onChangeText={props.onChangeCoachAssignmentDescription}
          placeholder="Assignment details"
          placeholderTextColor="#64748B"
          multiline
          style={[styles.input, styles.notesInput]}
        />
        <TextInput
          value={props.coachAssignmentDueAt}
          onChangeText={props.onChangeCoachAssignmentDueAt}
          placeholder="Due at (ISO or local date/time)"
          placeholderTextColor="#64748B"
          style={styles.input}
        />
        <View style={styles.inlineActions}>
          <ActionButton
            label={`Type: ${props.coachAssignmentType.replaceAll("_", " ")}`}
            onPress={props.onCycleCoachAssignmentType}
            tone="secondary"
          />
          <ActionButton
            label={`Kind: ${props.coachAssignmentKind === "training" ? "Training" : "Upload"}`}
            onPress={props.onCycleCoachAssignmentKind}
            tone="secondary"
          />
        </View>
        {props.coachAssignmentKind === "upload" ? (
          <TextInput
            value={props.coachAssignmentExternalUrl}
            onChangeText={props.onChangeCoachAssignmentExternalUrl}
            placeholder="Optional coach link"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
        ) : null}
        <ActionButton label="Select Recipients" onPress={props.onOpenCoachAssignmentTargets} />
        <View style={styles.targetCard}>
          <Pressable
            accessibilityRole="button"
            onPress={props.onToggleCoachAssignmentAll}
            style={[
              styles.selectionChip,
              props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipActive : null
            ]}
          >
            <Text
              style={[
                styles.selectionChipText,
                props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipTextActive : null
              ]}
            >
              Select All Team Members
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => props.onToggleCoachAssignmentExpandedSection("groups")}
            style={styles.expandHeader}
          >
            <Text style={styles.sectionLabel}>Groups</Text>
            <Text style={styles.expandLabel}>{props.coachAssignmentExpandedSections.groups ? "Hide" : "Show"}</Text>
          </Pressable>
          {props.coachAssignmentExpandedSections.groups ? (
            <View style={styles.recipientWrap}>
              {props.coachGroups.map((group) => {
                const isSelected = props.coachAssignmentTargetSelection.selectedGroupIds.includes(group.id);
                return (
                  <Pressable
                    key={group.id}
                    accessibilityRole="button"
                    onPress={() => props.onToggleCoachAssignmentGroup(group.id)}
                    style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                      {group.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => props.onToggleCoachAssignmentExpandedSection("members")}
            style={styles.expandHeader}
          >
            <Text style={styles.sectionLabel}>Athletes</Text>
            <Text style={styles.expandLabel}>{props.coachAssignmentExpandedSections.members ? "Hide" : "Show"}</Text>
          </Pressable>
          {props.coachAssignmentExpandedSections.members ? (
            <View style={styles.recipientWrap}>
              {props.coachRosterMembers.map((member) => {
                const isSelected = props.coachAssignmentTargetSelection.selectedMemberIds.includes(member.userId);
                return (
                  <Pressable
                    key={member.userId}
                    accessibilityRole="button"
                    onPress={() => props.onToggleCoachAssignmentMember(member.userId)}
                    style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                      {member.displayName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <ActionButton label="Create Coach Assignment" onPress={props.onCreateCoachAssignment} />
        </View>
      </View>
    </SectionCard>
  );
}

export function AssignmentsScreen(props: AssignmentsScreenProps): React.JSX.Element {
  const runtimeConfig = useMobileRuntimeConfig();
  const isReleaseVariant = runtimeConfig.isReleasePresentation;
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [selectedCoachAssignmentId, setSelectedCoachAssignmentId] = useState<string | null>(null);
  const [coachAssignmentFilter, setCoachAssignmentFilter] = useState<CoachAssignmentListFilter>("all");
  const [athleteAssignmentFilter, setAthleteAssignmentFilter] = useState<AthleteAssignmentListFilter>("all");
  const [athleteAssignmentSearch, setAthleteAssignmentSearch] = useState("");
  const [coachReviewDrafts, setCoachReviewDrafts] = useState<Record<string, string>>({});
  const [coachBulkReviewDrafts, setCoachBulkReviewDrafts] = useState<Record<string, string>>({});
  const selectedAssignment = props.assignments.find((assignment) => assignment.id === selectedAssignmentId) ?? null;
  const selectedCoachAssignment =
    props.coachPreviewAssignments.find((assignment) => assignment.id === selectedCoachAssignmentId) ?? null;
  const normalizedAthleteAssignmentSearch = athleteAssignmentSearch.trim().toLowerCase();
  const visibleAssignments = selectedAssignmentId
    ? props.assignments.filter((assignment) => assignment.id === selectedAssignmentId)
    : props.assignments.filter((assignment) => {
        if (!matchesAthleteAssignmentFilter(assignment, athleteAssignmentFilter)) {
          return false;
        }

        if (!normalizedAthleteAssignmentSearch) {
          return true;
        }

        return [
          assignment.title,
          assignment.description,
          assignment.coachName,
          assignment.type.replaceAll("_", " "),
          assignment.kind
        ].some((value) => value.toLowerCase().includes(normalizedAthleteAssignmentSearch));
      });
  const visibleCoachAssignments = selectedCoachAssignmentId
    ? props.coachPreviewAssignments.filter((assignment) => assignment.id === selectedCoachAssignmentId)
    : props.coachPreviewAssignments.filter((assignment) => matchesCoachAssignmentFilter(assignment, coachAssignmentFilter));
  const athleteAssignmentSummary = useMemo(
    () => ({
      todo: props.assignments.filter(
        (assignment) => assignment.status === "assigned" || assignment.status === "in_progress"
      ).length,
      submitted: props.assignments.filter((assignment) => assignment.status === "submitted").length,
      reviewed: props.assignments.filter((assignment) => assignment.status === "reviewed").length
    }),
    [props.assignments]
  );

  React.useEffect(() => {
    if (!props.routeSelection) {
      return;
    }

    if (props.routeSelection.coachAssignmentId) {
      setSelectedCoachAssignmentId(props.routeSelection.coachAssignmentId);
      setSelectedAssignmentId(null);
      return;
    }

    if (props.routeSelection.athleteAssignmentId) {
      setSelectedAssignmentId(props.routeSelection.athleteAssignmentId);
      setSelectedCoachAssignmentId(null);
    }
  }, [props.routeSelection]);

  if (selectedCoachAssignment) {
    const submissionGroups = getCoachSubmissionGroups(selectedCoachAssignment);

    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Assignments</Text>
        <ActionButton
          label="Back to Assignment List"
          onPress={() => {
            setSelectedCoachAssignmentId(null);
          }}
          tone="secondary"
        />
        <SectionCard
          title={selectedCoachAssignment.title}
          subtitle={`${selectedCoachAssignment.kind === "training" ? "Training" : "Upload"} | ${selectedCoachAssignment.type.replaceAll("_", " ")} | Due ${formatDueAt(selectedCoachAssignment.dueAt)}`}
        >
          <View style={styles.stack}>
            <View style={styles.detailMetricGrid}>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Recipients</Text>
                <Text style={styles.detailMetricValue}>{selectedCoachAssignment.recipientCount}</Text>
                <Text style={styles.helperText}>athletes targeted</Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Awaiting Review</Text>
                <Text style={styles.detailMetricValue}>{submissionGroups.awaitingReview.length}</Text>
                <Text style={styles.helperText}>athletes submitted</Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Reviewed</Text>
                <Text style={styles.detailMetricValue}>{submissionGroups.reviewed.length}</Text>
                <Text style={styles.helperText}>coach-reviewed</Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Review Coverage</Text>
                <Text style={styles.detailMetricValue}>
                  {selectedCoachAssignment.recipientCount
                    ? `${Math.round((submissionGroups.reviewed.length / selectedCoachAssignment.recipientCount) * 100)}%`
                    : "0%"}
                </Text>
                <Text style={styles.helperText}>of recipients reviewed</Text>
              </View>
            </View>
            <Text style={styles.body}>{selectedCoachAssignment.description}</Text>
            <View style={styles.detailSectionCard}>
              <Text style={styles.sectionLabel}>Recipients</Text>
              <View style={styles.recipientWrap}>
                {selectedCoachAssignment.targetLabels.map((label) => (
                  <View key={`${selectedCoachAssignment.id}-${label}`} style={styles.selectionChip}>
                    <Text style={styles.selectionChipText}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.detailSectionCard}>
              <Text style={styles.sectionLabel}>Awaiting Athlete Submission</Text>
              {submissionGroups.awaitingAthletes.length ? (
                <View style={styles.stack}>
                  {submissionGroups.awaitingAthletes.map((submission) => (
                    <View key={`${selectedCoachAssignment.id}-${submission.athleteId}`} style={styles.submissionRow}>
                      <View style={styles.submissionCopy}>
                        <Text style={styles.activityTitle}>{submission.athleteName}</Text>
                        <Text style={styles.helperText}>
                          {submission.status === "in_progress" ? "Started but not submitted" : "No submission yet"}
                        </Text>
                      </View>
                      <ActionButton
                        label="Open Athlete"
                        onPress={() => props.onOpenCoachAthlete(submission.athleteId)}
                        tone="secondary"
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyState}>All selected athletes have submitted.</Text>
              )}
            </View>
            <View style={styles.detailSectionCard}>
              <Text style={styles.sectionLabel}>Awaiting Coach Review</Text>
              {submissionGroups.awaitingReview.length ? (
                <View style={styles.stack}>
                  <View style={styles.bulkActionCard}>
                    <Text style={styles.sectionLabel}>Bulk Review</Text>
                    <Text style={styles.helperText}>
                      Mark every submitted athlete as reviewed in one step, with an optional shared note.
                    </Text>
                    <TextInput
                      onChangeText={(value) =>
                        setCoachBulkReviewDrafts((current) => ({
                          ...current,
                          [selectedCoachAssignment.id]: value
                        }))
                      }
                      placeholder="Optional note to apply to every submitted athlete"
                      placeholderTextColor="#64748B"
                      style={[styles.input, styles.reviewInput]}
                      value={coachBulkReviewDrafts[selectedCoachAssignment.id] ?? ""}
                    />
                    <ActionButton
                      label={`Review All Submitted (${submissionGroups.awaitingReview.length})`}
                      onPress={() =>
                        props.onBulkReviewCoachSubmissions(
                          selectedCoachAssignment.id,
                          submissionGroups.awaitingReview.map((submission) => ({
                            athleteId: submission.athleteId,
                            athleteName: submission.athleteName
                          })),
                          coachBulkReviewDrafts[selectedCoachAssignment.id]
                        )
                      }
                      tone="secondary"
                    />
                  </View>
                  {submissionGroups.awaitingReview.map((submission) => (
                    <View key={`${selectedCoachAssignment.id}-${submission.athleteId}`} style={styles.submissionRow}>
                      <View style={[styles.submissionCopy, styles.stack]}>
                        <View style={styles.stack}>
                          <Text style={styles.activityTitle}>{submission.athleteName}</Text>
                          <Text style={styles.helperText}>
                            Submitted {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : "recently"}
                          </Text>
                        </View>
                        <TextInput
                          onChangeText={(value) =>
                            setCoachReviewDrafts((current) => ({
                              ...current,
                              [`${selectedCoachAssignment.id}:${submission.athleteId}`]: value
                            }))
                          }
                          placeholder="Optional review note for the athlete"
                          placeholderTextColor="#64748B"
                          style={[styles.input, styles.reviewInput]}
                          value={coachReviewDrafts[`${selectedCoachAssignment.id}:${submission.athleteId}`] ?? ""}
                        />
                      </View>
                      <ActionButton
                        label="Mark Reviewed"
                        onPress={() =>
                          props.onReviewCoachSubmission(
                            selectedCoachAssignment.id,
                            submission.athleteId,
                            submission.athleteName,
                            coachReviewDrafts[`${selectedCoachAssignment.id}:${submission.athleteId}`]
                          )
                        }
                        tone="secondary"
                      />
                      <ActionButton
                        label="Open Athlete"
                        onPress={() => props.onOpenCoachAthlete(submission.athleteId)}
                        tone="secondary"
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyState}>No athlete submissions are waiting on coach review.</Text>
              )}
            </View>
            <View style={styles.detailSectionCard}>
              <Text style={styles.sectionLabel}>Reviewed</Text>
              {submissionGroups.reviewed.length ? (
                <View style={styles.stack}>
                  {submissionGroups.reviewed.map((submission) => (
                    <View key={`${selectedCoachAssignment.id}-${submission.athleteId}`} style={styles.reviewedSubmissionCard}>
                      <Text style={styles.activityTitle}>{submission.athleteName}</Text>
                      <Text style={styles.helperText}>
                        {submission.reviewedAt ? `Reviewed ${new Date(submission.reviewedAt).toLocaleString()}` : "Reviewed"}
                      </Text>
                      {submission.coachReviewNote ? (
                        <Text style={styles.body}>{submission.coachReviewNote}</Text>
                      ) : null}
                      <ActionButton
                        label="Open Athlete"
                        onPress={() => props.onOpenCoachAthlete(submission.athleteId)}
                        tone="secondary"
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyState}>No submissions have been reviewed yet.</Text>
              )}
            </View>
            {selectedCoachAssignment.externalUrl ? (
              <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(selectedCoachAssignment.externalUrl!)}>
                <Text style={styles.link}>Open coach link</Text>
              </Pressable>
            ) : null}
          </View>
        </SectionCard>
      </ScrollView>
    );
  }

  if (selectedAssignment) {
    const uploadDraft = props.assignmentUploadDrafts[selectedAssignment.id];
    const uploadDraftMeta = formatDraftMeta(uploadDraft);
    const noteValue = props.assignmentNotes[selectedAssignment.id] ?? selectedAssignment.notes ?? "";
    const isSubmitting = props.submittingAssignmentId === selectedAssignment.id;
    const reviewTimestamp = formatReviewTimestamp(selectedAssignment.reviewedAt);

    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Assignments</Text>
        <ActionButton
          label="Back to Assignment List"
          onPress={() => {
            setSelectedAssignmentId(null);
          }}
          tone="secondary"
        />
        <SectionCard
          title={selectedAssignment.title}
          subtitle={`Due ${formatDueAt(selectedAssignment.dueAt)} | ${selectedAssignment.type.replaceAll("_", " ")} | ${selectedAssignment.coachName}`}
        >
          <View style={styles.stack}>
            <View style={styles.badgeRow}>
              <Text style={[styles.badge, styles.kindBadge]}>
                {selectedAssignment.kind === "training" ? "Training" : "Upload"}
              </Text>
              <Text style={[styles.badge, styles.statusBadge]}>{selectedAssignment.status.replace("_", " ")}</Text>
            </View>
            {reviewTimestamp ? (
              <View style={styles.reviewMetaCard}>
                <Text style={styles.reviewMetaLabel}>Coach Review</Text>
                <Text style={styles.reviewMetaValue}>{reviewTimestamp}</Text>
                {selectedAssignment.coachReviewNote ? <Text style={styles.body}>{selectedAssignment.coachReviewNote}</Text> : null}
              </View>
            ) : null}
            <View style={styles.detailMetricGrid}>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Linked</Text>
                <Text style={styles.detailMetricValue}>
                  {selectedAssignment.kind === "training"
                    ? selectedAssignment.linkedActivities.length
                    : selectedAssignment.uploads.length}
                </Text>
                <Text style={styles.helperText}>
                  {selectedAssignment.kind === "training" ? "training items attached" : "submitted uploads"}
                </Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Available</Text>
                <Text style={styles.detailMetricValue}>
                  {selectedAssignment.kind === "training"
                    ? selectedAssignment.availableActivities.length
                    : uploadDraft
                      ? "1"
                      : "0"}
                </Text>
                <Text style={styles.helperText}>
                  {selectedAssignment.kind === "training" ? "additional runs to add" : "new upload draft selected"}
                </Text>
              </View>
            </View>
            <Text style={styles.body}>{selectedAssignment.description}</Text>
            {selectedAssignment.externalUrl ? (
              <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(selectedAssignment.externalUrl!)}>
                <Text style={styles.link}>Open coach link</Text>
              </Pressable>
            ) : null}
            {selectedAssignment.kind === "training" ? (
              <View style={styles.stack}>
                {!isReleaseVariant ? (
                  <StatusPanel
                    title="Training"
                    body="Matching Strava runs can be added here, and linked runs can be removed with a swipe."
                  />
                ) : null}
                <View style={styles.detailSectionCard}>
                  <Text style={styles.sectionLabel}>Submitted Activities</Text>
                  {selectedAssignment.linkedActivities.length ? (
                    <View style={styles.stack}>
                      {selectedAssignment.linkedActivities.map((activity) => (
                        <SwipeToRemoveRow
                          key={activity.id}
                          onRemove={() => {
                            props.onRemoveActivity(selectedAssignment.id, activity.id);
                          }}
                        >
                          <TrainingActivityRow activity={activity} />
                        </SwipeToRemoveRow>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.emptyState}>No activities linked yet for this assignment day.</Text>
                  )}
                </View>
                <View style={styles.detailSectionCard}>
                  <Text style={styles.sectionLabel}>Available Activities</Text>
                  {selectedAssignment.availableActivities.length ? (
                    <View style={styles.stack}>
                      {selectedAssignment.availableActivities.map((activity) => (
                        <View key={activity.id} style={styles.availableActivityCard}>
                          <View style={styles.availableActivityCopy}>
                            <Text style={styles.activityTitle}>{activity.title}</Text>
                            <Text style={styles.activityMeta}>{formatActivityMeta(activity)}</Text>
                          </View>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => props.onAddActivity(selectedAssignment.id, activity.id)}
                            style={styles.addActivityButton}
                          >
                            <Text style={styles.addActivityButtonText}>+</Text>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.emptyState}>No additional runs from that day are available to add.</Text>
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.stack}>
                {!isReleaseVariant ? <StatusPanel title="Upload" body="Add a file, photo, or video for this assignment." /> : null}
                {selectedAssignment.uploads.length ? (
                  <View style={styles.detailSectionCard}>
                    <Text style={styles.sectionLabel}>Submitted Uploads</Text>
                    <View style={styles.stack}>
                      {selectedAssignment.uploads.map((upload) => (
                        <View key={upload.id} style={styles.uploadCard}>
                          <Text style={styles.uploadName}>{upload.fileName}</Text>
                          <Text style={styles.uploadMeta}>
                            {upload.kind} | {upload.status}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
                <View style={styles.inlineActions}>
                  <ActionButton
                    label="Add Photo / Video"
                    onPress={() => props.onPickMedia(selectedAssignment.id)}
                    tone="secondary"
                  />
                  <ActionButton label="Add File" onPress={() => props.onPickDocument(selectedAssignment.id)} tone="secondary" />
                </View>
                {uploadDraft ? (
                  <View style={styles.selectedUploadCard}>
                    <Text style={styles.uploadName}>{uploadDraft.name}</Text>
                    {uploadDraftMeta ? <Text style={styles.uploadMeta}>{uploadDraftMeta}</Text> : null}
                    <ActionButton
                      label="Clear Selected Upload"
                      onPress={() => props.onClearUpload(selectedAssignment.id)}
                      tone="secondary"
                    />
                  </View>
                ) : (
                  <Text style={styles.emptyState}>No new upload selected yet.</Text>
                )}
              </View>
            )}
            <TextInput
              onChangeText={(value) => props.onChangeNotes(selectedAssignment.id, value)}
              placeholder={
                selectedAssignment.kind === "training"
                  ? "Optional note about splits, effort, or changes"
                  : "Optional note about what you uploaded"
              }
              placeholderTextColor="#64748B"
              style={[styles.input, styles.notesInput]}
              value={noteValue}
            />
            <ActionButton
              disabled={isSubmitting}
              label={
                isSubmitting
                  ? "Saving..."
                  : selectedAssignment.kind === "training"
                    ? "Save Training Submission"
                    : "Submit Upload"
              }
              onPress={() => props.onSubmit(selectedAssignment.id)}
              tone={selectedAssignment.status === "submitted" || selectedAssignment.status === "reviewed" ? "secondary" : "primary"}
            />
          </View>
        </SectionCard>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Assignments</Text>
      {props.isLoading ? (
        <SectionCard
          title="Refreshing Assignments"
          subtitle="Loading the latest submission and review state."
        >
          <View style={styles.stack}>
            <View style={styles.detailMetricGrid}>
              {[0, 1, 2].map((index) => (
                <View key={index} style={styles.detailMetricCard}>
                  <LoadingSkeleton height={10} width="46%" />
                  <LoadingSkeleton height={24} width="44%" />
                  <LoadingSkeleton height={10} width="68%" />
                </View>
              ))}
            </View>
            <LoadingSkeleton height={42} />
            {[0, 1, 2].map((index) => (
              <View key={index} style={styles.previewAssignmentCard}>
                <LoadingSkeleton height={16} width="42%" />
                <LoadingSkeleton height={12} width="58%" />
                <LoadingSkeleton height={12} width="72%" />
                <View style={styles.coachStatusRow}>
                  {[0, 1, 2].map((chip) => (
                    <View key={chip} style={styles.statusPill}>
                      <LoadingSkeleton height={10} width={72} />
                    </View>
                  ))}
                </View>
                <LoadingSkeleton height={40} width="56%" />
              </View>
            ))}
          </View>
        </SectionCard>
      ) : null}
      {!props.isLoading ? (
        <>
      {props.coachModeEnabled ? (
        <SectionCard
          title="Current Assignments"
          subtitle="Track what is active and who has already completed each assignment."
        >
          <View style={styles.stack}>
            <View style={styles.coachFilterRow}>
              {([
                ["all", "All"],
                ["pending", "Pending"],
                ["review", "Awaiting Review"],
                ["reviewed", "Reviewed"]
              ] as const).map(([value, label]) => {
                const isActive = coachAssignmentFilter === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    onPress={() => setCoachAssignmentFilter(value)}
                    style={[styles.selectionChip, isActive ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isActive ? styles.selectionChipTextActive : null]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {visibleCoachAssignments.length ? (
              visibleCoachAssignments.map((assignment) => {
                const submissionGroups = getCoachSubmissionGroups(assignment);

                return (
                  <View key={assignment.id} style={styles.previewAssignmentCard}>
                    <Text style={styles.activityTitle}>{assignment.title}</Text>
                    <Text style={styles.assignmentMeta}>
                      {assignment.kind === "training" ? "Training" : "Upload"} | {assignment.type.replaceAll("_", " ")}
                    </Text>
                    <Text style={styles.helperText}>{assignment.targetLabels.join(", ")}</Text>
                    <Text style={styles.helperText}>
                      {assignment.recipientCount} athletes | Due {formatDueAt(assignment.dueAt)}
                    </Text>
                    <View style={styles.coachStatusRow}>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillLabel}>{submissionGroups.awaitingAthletes.length} pending</Text>
                      </View>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillLabel}>{submissionGroups.awaitingReview.length} to review</Text>
                      </View>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillLabel}>{submissionGroups.reviewed.length} reviewed</Text>
                      </View>
                    </View>
                    <View style={styles.completionCard}>
                      <Text style={styles.sectionLabel}>Recent Progress</Text>
                      {assignment.completedAthleteNames.length ? (
                        <View style={styles.recipientWrap}>
                          {assignment.completedAthleteNames.map((athleteName) => (
                            <View key={`${assignment.id}-${athleteName}`} style={styles.completionChip}>
                              <Text style={styles.completionChipText}>{athleteName}</Text>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <Text style={styles.emptyState}>No athlete submissions yet.</Text>
                      )}
                    </View>
                    <Text style={styles.body}>{assignment.description}</Text>
                    {assignment.externalUrl ? <Text style={styles.link}>{assignment.externalUrl}</Text> : null}
                    {!selectedCoachAssignmentId ? (
                      <ActionButton
                        label="Open Assignment"
                        onPress={() => setSelectedCoachAssignmentId(assignment.id)}
                        tone="secondary"
                      />
                    ) : null}
                  </View>
                );
              })
            ) : (
              <StatusPanel
                title="No assignments in this view"
                body={
                  coachAssignmentFilter === "all"
                    ? "Use the plus button to create the first assignment."
                    : "No assignments currently match this coach filter."
                }
              />
            )}
          </View>
        </SectionCard>
      ) : null}
      {props.coachModeEnabled && props.isCoachComposerOpen ? <CoachComposer {...props} /> : null}
      {!props.coachModeEnabled && props.assignments.length ? (
        <SectionCard
          title="Assignments"
          subtitle="Filter by status and jump back into the right assignment."
        >
          <View style={styles.stack}>
            <View style={styles.detailMetricGrid}>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>To Do</Text>
                <Text style={styles.detailMetricValue}>{athleteAssignmentSummary.todo}</Text>
                <Text style={styles.helperText}>needs submission work</Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Submitted</Text>
                <Text style={styles.detailMetricValue}>{athleteAssignmentSummary.submitted}</Text>
                <Text style={styles.helperText}>waiting on coach review</Text>
              </View>
              <View style={styles.detailMetricCard}>
                <Text style={styles.detailMetricLabel}>Reviewed</Text>
                <Text style={styles.detailMetricValue}>{athleteAssignmentSummary.reviewed}</Text>
                <Text style={styles.helperText}>coach response ready</Text>
              </View>
            </View>
            <TextInput
              value={athleteAssignmentSearch}
              onChangeText={setAthleteAssignmentSearch}
              placeholder="Search title, coach, type, or details"
              placeholderTextColor="#64748B"
              style={styles.input}
            />
            <View style={styles.coachFilterRow}>
              {([
                ["all", "All"],
                ["todo", "To Do"],
                ["submitted", "Submitted"],
                ["reviewed", "Reviewed"]
              ] as const).map(([value, label]) => {
                const isActive = athleteAssignmentFilter === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    onPress={() => setAthleteAssignmentFilter(value)}
                    style={[styles.selectionChip, isActive ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isActive ? styles.selectionChipTextActive : null]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>
              Showing {visibleAssignments.length} of {props.assignments.length}.
            </Text>
          </View>
        </SectionCard>
      ) : null}
      {!props.coachModeEnabled && props.assignments.length ? (
        visibleAssignments.map((assignment) => {
          const uploadDraft = props.assignmentUploadDrafts[assignment.id];
          const uploadDraftMeta = formatDraftMeta(uploadDraft);
          const noteValue = props.assignmentNotes[assignment.id] ?? assignment.notes ?? "";
          const isSubmitting = props.submittingAssignmentId === assignment.id;

          return (
            <SectionCard
              key={assignment.id}
              title={assignment.title}
              subtitle={`Due ${formatDueAt(assignment.dueAt)} | ${assignment.type.replaceAll("_", " ")} | ${assignment.coachName}`}
            >
              <View style={styles.stack}>
                <View style={styles.badgeRow}>
                  <Text style={[styles.badge, styles.kindBadge]}>{assignment.kind === "training" ? "Training" : "Upload"}</Text>
                  <Text style={[styles.badge, styles.statusBadge]}>{assignment.status.replace("_", " ")}</Text>
                </View>
                {assignment.reviewedAt ? <Text style={styles.helperText}>{formatReviewTimestamp(assignment.reviewedAt)}</Text> : null}
                {!assignment.reviewedAt && assignment.status === "submitted" ? (
                  <Text style={styles.helperText}>Submitted and waiting on coach review.</Text>
                ) : null}
                <Text style={styles.body}>{assignment.description}</Text>
                {assignment.externalUrl ? (
                  <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(assignment.externalUrl!)}>
                    <Text style={styles.link}>Open coach link</Text>
                  </Pressable>
                ) : null}
                {!selectedAssignmentId ? (
                  <ActionButton
                    label={getAthleteAssignmentPrimaryActionLabel(assignment)}
                    onPress={() => setSelectedAssignmentId(assignment.id)}
                    tone="secondary"
                  />
                ) : null}
                {assignment.kind === "training" ? (
                  <View style={styles.stack}>
                    {!isReleaseVariant ? (
                      <StatusPanel
                        title="Training"
                        body="Matching Strava runs can be added here, and linked runs can be removed with a swipe."
                      />
                    ) : null}
                    <Text style={styles.sectionLabel}>Submitted Activities</Text>
                    {assignment.linkedActivities.length ? (
                      <View style={styles.stack}>
                        {assignment.linkedActivities.map((activity) => (
                          <SwipeToRemoveRow
                            key={activity.id}
                            onRemove={() => {
                              props.onRemoveActivity(assignment.id, activity.id);
                            }}
                          >
                            <TrainingActivityRow activity={activity} />
                          </SwipeToRemoveRow>
                        ))}
                      </View>
                    ) : (
                      <Text style={styles.emptyState}>No activities linked yet for this assignment day.</Text>
                    )}
                    <Text style={styles.sectionLabel}>Available Activities</Text>
                    {assignment.availableActivities.length ? (
                      <View style={styles.stack}>
                        {assignment.availableActivities.map((activity) => (
                          <View key={activity.id} style={styles.availableActivityCard}>
                            <View style={styles.availableActivityCopy}>
                              <Text style={styles.activityTitle}>{activity.title}</Text>
                              <Text style={styles.activityMeta}>{formatActivityMeta(activity)}</Text>
                            </View>
                            <Pressable
                              accessibilityRole="button"
                              onPress={() => props.onAddActivity(assignment.id, activity.id)}
                              style={styles.addActivityButton}
                            >
                              <Text style={styles.addActivityButtonText}>+</Text>
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={styles.emptyState}>No additional runs from that day are available to add.</Text>
                    )}
                  </View>
                ) : (
                  <View style={styles.stack}>
                    {!isReleaseVariant ? <StatusPanel title="Upload" body="Add a file, photo, or video for this assignment." /> : null}
                    {assignment.uploads.length ? (
                      <View style={styles.stack}>
                        <Text style={styles.sectionLabel}>Submitted Uploads</Text>
                        {assignment.uploads.map((upload) => (
                          <View key={upload.id} style={styles.uploadCard}>
                            <Text style={styles.uploadName}>{upload.fileName}</Text>
                            <Text style={styles.uploadMeta}>
                              {upload.kind} | {upload.status}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                    <View style={styles.inlineActions}>
                      <ActionButton label="Add Photo / Video" onPress={() => props.onPickMedia(assignment.id)} tone="secondary" />
                      <ActionButton label="Add File" onPress={() => props.onPickDocument(assignment.id)} tone="secondary" />
                    </View>
                    {uploadDraft ? (
                      <View style={styles.selectedUploadCard}>
                        <Text style={styles.uploadName}>{uploadDraft.name}</Text>
                        {uploadDraftMeta ? <Text style={styles.uploadMeta}>{uploadDraftMeta}</Text> : null}
                        <ActionButton
                          label="Clear Selected Upload"
                          onPress={() => props.onClearUpload(assignment.id)}
                          tone="secondary"
                        />
                      </View>
                    ) : (
                      <Text style={styles.emptyState}>No new upload selected yet.</Text>
                    )}
                  </View>
                )}
                <TextInput
                  onChangeText={(value) => props.onChangeNotes(assignment.id, value)}
                  placeholder={
                    assignment.kind === "training"
                      ? "Optional note about splits, effort, or changes"
                      : "Optional note about what you uploaded"
                  }
                  placeholderTextColor="#64748B"
                  style={[styles.input, styles.notesInput]}
                  value={noteValue}
                />
                <ActionButton
                  disabled={isSubmitting}
                  label={
                    isSubmitting
                      ? "Saving..."
                      : assignment.kind === "training"
                        ? "Save Training Submission"
                        : "Submit Upload"
                  }
                  onPress={() => props.onSubmit(assignment.id)}
                  tone={assignment.status === "submitted" || assignment.status === "reviewed" ? "secondary" : "primary"}
                />
              </View>
            </SectionCard>
          );
        })
      ) : !props.coachModeEnabled ? (
        <StatusPanel
          title={props.assignments.length ? "No assignments in this view" : "No assignments yet"}
          body={
            props.assignments.length
              ? "No assignments match this filter."
              : "Join a team to unlock assignments."
          }
        />
      ) : null}
      {!props.assignments.length && props.coachModeEnabled && !props.coachPreviewAssignments.length ? (
        <ActionButton label="Open Team Hub" onPress={props.onBrowseTeams} tone="secondary" />
      ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  stack: { gap: 12 },
  inlineActions: { gap: 10 },
  coachFilterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  detailMetricGrid: { gap: 10 },
  detailMetricCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  detailMetricLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  detailMetricValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800"
  },
  detailSectionCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  bulkActionCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    padding: 12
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
  notesInput: { minHeight: 92, textAlignVertical: "top" },
  helperText: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
  body: { color: "#E2E8F0", fontSize: 14, lineHeight: 21 },
  link: { color: "#FDBA74", fontSize: 13, fontWeight: "700" },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { borderRadius: 999, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: "800" },
  kindBadge: { backgroundColor: "#1D4ED8", color: "#DBEAFE" },
  statusBadge: { backgroundColor: "#0F172A", color: "#CBD5E1", textTransform: "capitalize" },
  reviewMetaCard: {
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    padding: 12
  },
  reviewInput: {
    minHeight: 76,
    textAlignVertical: "top"
  },
  reviewedSubmissionCard: {
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    padding: 12
  },
  reviewMetaLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  reviewMetaValue: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  sectionLabel: { color: "#CBD5E1", fontSize: 13, fontWeight: "700" },
  emptyState: { color: "#94A3B8", fontSize: 14, lineHeight: 20 },
  previewAssignmentCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 14
  },
  assignmentMeta: { color: "#CBD5E1", fontSize: 12, textTransform: "capitalize" },
  coachStatusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  statusPill: {
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  statusPillLabel: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "800"
  },
  completionCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 12
  },
  completionChip: {
    backgroundColor: "#14532D",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  completionChipText: { color: "#DCFCE7", fontSize: 12, fontWeight: "700" },
  targetCard: {
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  recipientWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  selectionChip: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  selectionChipActive: {
    backgroundColor: "#F97316",
    borderColor: "#F97316"
  },
  selectionChipText: { color: "#CBD5E1", fontSize: 12, fontWeight: "700" },
  selectionChipTextActive: { color: "#FFF7ED" },
  expandHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  expandLabel: { color: "#F97316", fontSize: 12, fontWeight: "700" },
  swipeShell: { position: "relative" },
  removeAction: {
    alignItems: "center",
    backgroundColor: "#7F1D1D",
    borderRadius: 14,
    bottom: 0,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    top: 0,
    width: 88
  },
  removeActionText: { color: "#FEE2E2", fontSize: 12, fontWeight: "800" },
  swipeCard: { backgroundColor: "#111827", borderRadius: 14 },
  activityCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  activityTitle: { color: "#F8FAFC", fontSize: 14, fontWeight: "800" },
  activityMeta: { color: "#CBD5E1", fontSize: 12, lineHeight: 17 },
  activityTime: { color: "#94A3B8", fontSize: 12 },
  availableActivityCard: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    padding: 14
  },
  availableActivityCopy: { flex: 1, gap: 4 },
  addActivityButton: {
    alignItems: "center",
    backgroundColor: "#F97316",
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  addActivityButtonText: { color: "#FFF7ED", fontSize: 18, fontWeight: "800" },
  submissionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  submissionCopy: {
    flex: 1,
    gap: 4
  },
  uploadCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  uploadName: { color: "#F8FAFC", fontSize: 14, fontWeight: "700" },
  uploadMeta: { color: "#94A3B8", fontSize: 12, lineHeight: 17, textTransform: "capitalize" },
  selectedUploadCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 14
  }
});

