import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Club, ClubMemberSummary, Event, EventAttendeeSummary, ExperienceLevel, NormalizedActivity } from "@victorylap/domain";
import { ClubCard } from "../clubs/club-card";
import { CreateClubCard } from "../clubs/create-club-card";
import { CreateEventCard } from "../clubs/create-event-card";
import { DiscoveryFilterCard } from "../clubs/discovery-filter-card";
import { EventCard } from "../clubs/event-card";
import { MemberListCard } from "../clubs/member-list-card";
import { ActivityCard } from "../activities/activity-card";
import { ActivityDetailCard } from "../activities/activity-detail-card";
import { ActionButton } from "../home/action-button";
import { LoadingSkeleton } from "../home/loading-skeleton";
import { StatusPanel } from "../home/status-panel";

type CoachDisciplineRole = "mid_distance" | "long_distance" | "cross_country" | "sprinter";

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
  weeklyMileageMiles: number;
  groupIds: string[];
  groupLabels: string[];
  coachNotes: string;
  coachNotesUpdatedAt?: string;
  coachNotesUpdatedByLabel?: string;
};

type CoachActionMode = "actions" | "group" | "event" | "assignment" | "assignmentTargets" | "invite" | null;
type CoachAttendanceStatus = "confirmed" | "absent" | "excused";
type CoachAttendanceMetadata = {
  markedAt?: string;
  markedByLabel?: string;
};
type CoachRosterFollowUpFilter = "all" | "pending" | "review" | "reviewed" | "attendance";
type EventListFilter = "upcoming" | "past" | "all";
type CoachRosterWorkflowSummary = {
  pendingCount: number;
  awaitingReviewCount: number;
  reviewedCount: number;
  completedCount: number;
  nextEventStatusLabel: string;
  nextEventHasAttention: boolean;
};
type CoachPreviewAssignment = {
  id: string;
  title: string;
  recipientCount: number;
  completedAthleteNames: string[];
  targetLabels: string[];
  dueAt: string;
  description?: string;
  submissionSummaries: Array<{
    athleteId: string;
    athleteName: string;
    status: "assigned" | "in_progress" | "submitted" | "reviewed";
    submittedAt?: string;
    reviewedAt?: string;
    coachReviewNote?: string;
  }>;
};

type CoachInviteSummary = {
  id: string;
  athleteName: string;
  contact: string;
  groupLabels: string[];
  createdAt: string;
};

type CoachAssignmentTargetSelection = {
  selectedAll: boolean;
  selectedGroupIds: string[];
  selectedMemberIds: string[];
};

function formatActivityDistance(distanceMeters: number): string {
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

function formatActivityStartedAt(startedAt: string): string {
  const date = new Date(startedAt);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString();
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}

function formatActivityPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = secondsPerKm % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}

function formatActivityVisibility(visibility: NormalizedActivity["visibility"]): string {
  if (visibility === "followers") {
    return "Followers";
  }

  return visibility.charAt(0).toUpperCase() + visibility.slice(1);
}

function getCoachAttendanceKey(eventId: string, userId: string): string {
  return `${eventId}:${userId}`;
}

function formatCoachAttendanceStatus(
  status: CoachAttendanceStatus | undefined,
  hasRsvp: boolean
): string {
  if (status === "confirmed") {
    return "Confirmed";
  }

  if (status === "absent") {
    return "Absent";
  }

  if (status === "excused") {
    return "Excused";
  }

  return hasRsvp ? "RSVP only" : "Unmarked";
}

function formatCoachAttendanceMeta(metadata: CoachAttendanceMetadata | undefined): string | null {
  if (!metadata?.markedAt) {
    return null;
  }

  const markedAt = new Date(metadata.markedAt);
  const markedAtLabel = Number.isNaN(markedAt.getTime())
    ? metadata.markedAt
    : markedAt.toLocaleString();

  return metadata.markedByLabel
    ? `Marked ${markedAtLabel} by ${metadata.markedByLabel}`
    : `Marked ${markedAtLabel}`;
}

function summarizeCoachRosterMemberWorkflow(
  member: CoachRosterViewMember,
  assignments: CoachPreviewAssignment[],
  nextEvent: Event | null,
  eventAttendees: Record<string, EventAttendeeSummary[]>,
  attendanceStatuses: Record<string, CoachAttendanceStatus>
): CoachRosterWorkflowSummary {
  const relevantAssignments = assignments.filter((assignment) => {
    if (assignment.targetLabels.includes("Entire Team")) {
      return true;
    }

    if (assignment.targetLabels.includes(member.displayName)) {
      return true;
    }

    return member.groupLabels.some((label) => assignment.targetLabels.includes(label));
  });

  const completedCount = relevantAssignments.filter((assignment) =>
    assignment.completedAthleteNames.includes(member.displayName)
  ).length;
  const pendingCount = Math.max(relevantAssignments.length - completedCount, 0);
  const awaitingReviewCount = pendingCount;
  const reviewedCount = completedCount;

  if (!nextEvent) {
    return {
      pendingCount,
      awaitingReviewCount,
      reviewedCount,
      completedCount,
      nextEventStatusLabel: "No upcoming event",
      nextEventHasAttention: false
    };
  }

  const hasRsvp = (eventAttendees[nextEvent.id] ?? []).some((attendee) => attendee.userId === member.userId);
  const attendanceStatus = attendanceStatuses[getCoachAttendanceKey(nextEvent.id, member.userId)];
  const nextEventStatusLabel = formatCoachAttendanceStatus(attendanceStatus, hasRsvp);
  const nextEventHasAttention = !attendanceStatus && !hasRsvp;

  return {
    pendingCount,
    awaitingReviewCount,
    reviewedCount,
    completedCount,
    nextEventStatusLabel,
    nextEventHasAttention
  };
}

type TeamScreenProps = {
  activeUserId: string | null;
  recentActivities: NormalizedActivity[];
  clubs: Club[];
  myClubs: Club[];
  selectedClubId: string | null;
  selectedClub: Club | null;
  isSelectedClubOwner: boolean;
  clubName: string;
  clubDescription: string;
  clubCity: string;
  onChangeClubName: (value: string) => void;
  onChangeClubDescription: (value: string) => void;
  onChangeClubCity: (value: string) => void;
  onSaveClub: () => void;
  isClubSaving: boolean;
  isLoading: boolean;
  clubEvents: Event[];
  clubMembers: ClubMemberSummary[];
  eventAttendees: Record<string, EventAttendeeSummary[]>;
  myRsvpEventIds: string[];
  onSelectClub: (club: Club) => void;
  onBackToCoachTeams: () => void;
  onJoinClub: (clubId: string) => void;
  onLeaveOrDeleteClub: () => void;
  onTransferOwnership: (userId: string) => void;
  onRemoveMember: (userId: string) => void;
  eventTitle: string;
  eventScheduledAt: string;
  eventDistanceKm: string;
  onChangeEventTitle: (value: string) => void;
  onChangeEventScheduledAt: (value: string) => void;
  onChangeEventDistanceKm: (value: string) => void;
  onCreateEvent: () => void;
  isEventSaving: boolean;
  onToggleRsvp: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  discoverySearch: string;
  discoveryCity: string;
  discoveryWeeklyMileage: string;
  discoverySkillBand: ExperienceLevel | "all";
  discoverySort: "recommended" | "name";
  onChangeDiscoverySearch: (value: string) => void;
  onChangeDiscoveryCity: (value: string) => void;
  onChangeDiscoveryWeeklyMileage: (value: string) => void;
  onChangeDiscoverySkillBand: (value: ExperienceLevel | "all") => void;
  onChangeDiscoverySort: (value: "recommended" | "name") => void;
  onApplyDiscovery: () => void;
  onResetDiscovery: () => void;
  coachModeEnabled: boolean;
  coachGroups: CoachGroupSummary[];
  coachRosterMembers: CoachRosterViewMember[];
  filteredCoachRosterMembers: CoachRosterViewMember[];
  coachRoleFilter: CoachDisciplineRole | "all";
  coachGroupFilter: string;
  coachGroupDraftName: string;
  coachGroupDraftParentId: string | null;
  onCycleCoachRoleFilter: () => void;
  onCycleCoachGroupFilter: () => void;
  onChangeCoachGroupDraftName: (value: string) => void;
  onCycleCoachGroupDraftParent: () => void;
  onCreateCoachGroup: () => void;
  onResetCoachFilters: () => void;
  onToggleMemberGroup: (userId: string, groupId: string) => void;
  onChangeCoachMemberNotes: (userId: string, value: string) => void;
  onSaveCoachMemberNotes: (userId: string) => void;
  savingCoachNotesUserId: string | null;
  coachAttendanceStatuses: Record<string, CoachAttendanceStatus>;
  coachAttendanceMetadata: Record<string, CoachAttendanceMetadata>;
  onCycleCoachAttendanceStatus: (eventId: string, userId: string) => void;
  onBulkSetCoachAttendanceStatus: (
    eventId: string,
    userIds: string[],
    status: CoachAttendanceStatus | null
  ) => void;
  coachActionMode: CoachActionMode;
  onSelectCoachActionMode: (mode: Exclude<CoachActionMode, null>) => void;
  onCloseCoachActionMenu: () => void;
  coachInviteName: string;
  coachInviteContact: string;
  coachInviteGroupIds: string[];
  coachPendingInvites: CoachInviteSummary[];
  coachPreviewAssignments: CoachPreviewAssignment[];
  routeSelection?: {
    coachAthleteId?: string | null;
    eventId?: string | null;
    clubMemberId?: string | null;
    requestKey: number;
  } | null;
  onChangeCoachInviteName: (value: string) => void;
  onChangeCoachInviteContact: (value: string) => void;
  onToggleCoachInviteGroup: (groupId: string) => void;
  onCreateCoachInvite: () => void;
  coachAssignmentTargetSelection: CoachAssignmentTargetSelection;
  coachAssignmentExpandedSections: {
    groups: boolean;
    members: boolean;
  };
  coachAssignmentTitle: string;
  coachAssignmentDescription: string;
  coachAssignmentDueAt: string;
  coachAssignmentType: "easy_run" | "tempo" | "track_session" | "long_run" | "strength" | "race_prep" | "recovery";
  coachAssignmentKind: "training" | "upload";
  coachAssignmentExternalUrl: string;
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
  onOpenCoachAssignment: (assignmentId: string) => void;
};

function formatCoachDisciplineRole(role: CoachDisciplineRole | "all"): string {
  return role === "all"
    ? "All Roles"
    : role.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatCoachGroupFilter(groupId: string, groups: CoachGroupSummary[]): string {
  if (groupId === "all") {
    return "All Groups";
  }

  return groups.find((group) => group.id === groupId)?.label ?? "All Groups";
}

function formatClubMeta(club: Club): string {
  return `${club.city} | ${club.memberCount ?? 0} athletes`;
}

function formatEventSummary(event: Event): string {
  return `${new Date(event.scheduledAt).toLocaleString()} | ${event.distanceKm} km | ${event.surface}`;
}

function getNextUpcomingEvent(events: Event[]): Event | null {
  const now = Date.now();
  return [...events]
    .filter((event) => !Number.isNaN(Date.parse(event.scheduledAt)))
    .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt))
    .find((event) => Date.parse(event.scheduledAt) >= now) ?? events[0] ?? null;
}

function isUpcomingEvent(event: Event): boolean {
  const timestamp = Date.parse(event.scheduledAt);
  if (Number.isNaN(timestamp)) {
    return false;
  }

  return timestamp >= Date.now();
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
  const labels = [...groupLabels, ...memberNames];

  return labels.length ? labels.join(", ") : "No recipients selected";
}

export function TeamScreen(props: TeamScreenProps): React.JSX.Element {
  const [selectedCoachAthleteId, setSelectedCoachAthleteId] = useState<string | null>(null);
  const [selectedClubMemberId, setSelectedClubMemberId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedCoachActivityId, setSelectedCoachActivityId] = useState<string | null>(null);
  const [coachRosterSearch, setCoachRosterSearch] = useState("");
  const [coachRosterFollowUpFilter, setCoachRosterFollowUpFilter] = useState<CoachRosterFollowUpFilter>("all");
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<EventListFilter>("upcoming");
  const recommendedClub = props.clubs.find((club) => !props.myClubs.some((myClub) => myClub.id === club.id));
  const selectedCoachAthlete = useMemo(
    () => props.coachRosterMembers.find((member) => member.userId === selectedCoachAthleteId) ?? null,
    [props.coachRosterMembers, selectedCoachAthleteId]
  );
  const selectedEvent = useMemo(
    () => props.clubEvents.find((event) => event.id === selectedEventId) ?? null,
    [props.clubEvents, selectedEventId]
  );
  const selectedClubMember = useMemo(
    () => props.clubMembers.find((member) => member.userId === selectedClubMemberId) ?? null,
    [props.clubMembers, selectedClubMemberId]
  );
  const nextClubEvent = useMemo(() => getNextUpcomingEvent(props.clubEvents), [props.clubEvents]);
  const visibleClubEvents = useMemo(() => {
    const normalizedSearch = eventSearch.trim().toLowerCase();

    return [...props.clubEvents]
      .filter((event) => {
        if (eventFilter === "upcoming" && !isUpcomingEvent(event)) {
          return false;
        }

        if (eventFilter === "past" && isUpcomingEvent(event)) {
          return false;
        }

        if (!normalizedSearch) {
          return true;
        }

        return [
          event.title,
          event.surface,
          new Date(event.scheduledAt).toLocaleDateString(),
          new Date(event.scheduledAt).toLocaleString()
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);
      })
      .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt));
  }, [eventFilter, eventSearch, props.clubEvents]);
  const eventSummary = useMemo(
    () => ({
      upcoming: props.clubEvents.filter((event) => isUpcomingEvent(event)).length,
      past: props.clubEvents.filter((event) => !isUpcomingEvent(event)).length
    }),
    [props.clubEvents]
  );
  const selectedClubMemberCount = props.clubMembers.length || props.selectedClub?.memberCount || 0;
  const selectedCoachAthleteAssignments = useMemo(() => {
    if (!selectedCoachAthlete) {
      return [];
    }

    return props.coachPreviewAssignments
      .filter((assignment) => {
        if (assignment.targetLabels.includes("Entire Team")) {
          return true;
        }

        if (assignment.targetLabels.includes(selectedCoachAthlete.displayName)) {
          return true;
        }

        return selectedCoachAthlete.groupLabels.some((label) => assignment.targetLabels.includes(label));
      })
      .map((assignment) => ({
        ...assignment,
        submissionSummary:
          assignment.submissionSummaries.find((submission) => submission.athleteId === selectedCoachAthlete.userId) ??
          null,
        isCompleted:
          assignment.submissionSummaries.some(
            (submission) =>
              submission.athleteId === selectedCoachAthlete.userId && submission.status === "reviewed"
          ) || assignment.completedAthleteNames.includes(selectedCoachAthlete.displayName)
      }));
  }, [props.coachPreviewAssignments, selectedCoachAthlete]);
  const selectedCoachAthleteNextPendingAssignment = useMemo(
    () =>
      selectedCoachAthleteAssignments.find((assignment) => {
        if (!assignment.submissionSummary) {
          return true;
        }

        return (
          assignment.submissionSummary.status === "assigned" ||
          assignment.submissionSummary.status === "in_progress"
        );
      }) ?? null,
    [selectedCoachAthleteAssignments]
  );
  const selectedCoachAthleteNextReviewAssignment = useMemo(
    () =>
      selectedCoachAthleteAssignments.find(
        (assignment) => assignment.submissionSummary?.status === "submitted"
      ) ?? null,
    [selectedCoachAthleteAssignments]
  );
  const selectedCoachAthleteActivities = useMemo(() => {
    if (!selectedCoachAthlete || selectedCoachAthlete.userId !== props.activeUserId) {
      return [];
    }

    return props.recentActivities.slice(0, 4);
  }, [props.activeUserId, props.recentActivities, selectedCoachAthlete]);
  const selectedCoachActivity = useMemo(
    () => selectedCoachAthleteActivities.find((activity) => activity.id === selectedCoachActivityId) ?? null,
    [selectedCoachAthleteActivities, selectedCoachActivityId]
  );
  const selectedCoachAthleteAttendedEvents = useMemo(() => {
    if (!selectedCoachAthlete) {
      return [];
    }

    return props.clubEvents.filter((event) =>
      (props.eventAttendees[event.id] ?? []).some((attendee) => attendee.userId === selectedCoachAthlete.userId)
    );
  }, [props.clubEvents, props.eventAttendees, selectedCoachAthlete]);
  const selectedCoachAthleteUpcomingEvent = useMemo(() => {
    if (!selectedCoachAthlete) {
      return null;
    }

    const now = Date.now();
    return (
      [...props.clubEvents]
        .filter((event) => Date.parse(event.scheduledAt) >= now)
        .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt))[0] ?? null
    );
  }, [props.clubEvents, selectedCoachAthlete]);
  const selectedCoachAthleteHasUpcomingRsvp = useMemo(() => {
    if (!selectedCoachAthlete || !selectedCoachAthleteUpcomingEvent) {
      return false;
    }

    return (props.eventAttendees[selectedCoachAthleteUpcomingEvent.id] ?? []).some(
      (attendee) => attendee.userId === selectedCoachAthlete.userId
    );
  }, [props.eventAttendees, selectedCoachAthlete, selectedCoachAthleteUpcomingEvent]);
  const selectedCoachAthleteUpcomingAttendanceStatus = useMemo(() => {
    if (!selectedCoachAthleteUpcomingEvent || !selectedCoachAthlete) {
      return undefined;
    }

    return props.coachAttendanceStatuses[
      getCoachAttendanceKey(selectedCoachAthleteUpcomingEvent.id, selectedCoachAthlete.userId)
    ];
  }, [props.coachAttendanceStatuses, selectedCoachAthlete, selectedCoachAthleteUpcomingEvent]);
  const selectedCoachAthleteUpcomingAttendanceMeta = useMemo(() => {
    if (!selectedCoachAthleteUpcomingEvent || !selectedCoachAthlete) {
      return undefined;
    }

    return props.coachAttendanceMetadata[
      getCoachAttendanceKey(selectedCoachAthleteUpcomingEvent.id, selectedCoachAthlete.userId)
    ];
  }, [props.coachAttendanceMetadata, selectedCoachAthlete, selectedCoachAthleteUpcomingEvent]);
  const selectedCoachAthleteCompletedAssignments = selectedCoachAthleteAssignments.filter(
    (assignment) => assignment.isCompleted
  ).length;
  const coachRosterWorkflowByUserId = useMemo(
    () =>
      Object.fromEntries(
        props.coachRosterMembers.map((member) => [
          member.userId,
          summarizeCoachRosterMemberWorkflow(
            member,
            props.coachPreviewAssignments,
            nextClubEvent,
            props.eventAttendees,
            props.coachAttendanceStatuses
          )
        ])
      ) as Record<string, CoachRosterWorkflowSummary>,
    [nextClubEvent, props.coachAttendanceStatuses, props.coachPreviewAssignments, props.coachRosterMembers, props.eventAttendees]
  );
  const visibleCoachRosterMembers = useMemo(() => {
    const normalizedSearch = coachRosterSearch.trim().toLowerCase();

    return props.filteredCoachRosterMembers.filter((member) => {
      const workflow = coachRosterWorkflowByUserId[member.userId];
      if (!workflow) {
        return false;
      }

      if (normalizedSearch) {
        const haystack = [
          member.displayName,
          member.homeCity,
          member.discipline.replaceAll("_", " "),
          ...member.groupLabels
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedSearch)) {
          return false;
        }
      }

      if (coachRosterFollowUpFilter === "pending") {
        return workflow.pendingCount > 0;
      }

      if (coachRosterFollowUpFilter === "review") {
        return workflow.pendingCount > 0;
      }

      if (coachRosterFollowUpFilter === "reviewed") {
        return workflow.pendingCount === 0 && workflow.reviewedCount > 0;
      }

      if (coachRosterFollowUpFilter === "attendance") {
        return workflow.nextEventHasAttention;
      }

      return true;
    });
  }, [coachRosterFollowUpFilter, coachRosterSearch, coachRosterWorkflowByUserId, props.filteredCoachRosterMembers]);

  React.useEffect(() => {
    if (!props.routeSelection) {
      return;
    }

    if (props.routeSelection.coachAthleteId) {
      setSelectedCoachAthleteId(props.routeSelection.coachAthleteId);
      setSelectedEventId(null);
      setSelectedClubMemberId(null);
      setSelectedCoachActivityId(null);
      return;
    }

    if (props.routeSelection.eventId) {
      setSelectedEventId(props.routeSelection.eventId);
      setSelectedCoachAthleteId(null);
      setSelectedClubMemberId(null);
      setSelectedCoachActivityId(null);
      return;
    }

    if (props.routeSelection.clubMemberId) {
      setSelectedClubMemberId(props.routeSelection.clubMemberId);
      setSelectedCoachAthleteId(null);
      setSelectedEventId(null);
      setSelectedCoachActivityId(null);
    }
  }, [props.routeSelection]);
  const showOverviewLoading =
    props.isLoading &&
    !selectedCoachAthlete &&
    !selectedClubMember &&
    !selectedEvent &&
    !selectedCoachActivity;

  if (props.coachModeEnabled) {
    if (!props.selectedClub) {
      if (showOverviewLoading) {
        return (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title}>Coach Teams</Text>
            <StatusPanel
              title="Refreshing team overview"
              body="Loading teams, roster summaries, and coach tools."
            />
            {[0, 1].map((index) => (
              <View key={index} style={styles.teamPickerCard}>
                <View style={styles.teamPickerCopy}>
                  <LoadingSkeleton height={16} width="52%" />
                  <LoadingSkeleton height={12} width="36%" />
                  <LoadingSkeleton height={12} width="82%" />
                </View>
                <LoadingSkeleton height={14} width={46} />
              </View>
            ))}
          </ScrollView>
        );
      }

      return (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Coach Teams</Text>
          <StatusPanel
            title="Coach Mode"
            body="Pick the team you want to manage. Once inside, Team Hub stays focused on that single roster."
          />
          {props.myClubs.length ? (
            props.myClubs.map((club) => (
              <Pressable
                key={club.id}
                accessibilityRole="button"
                onPress={() => {
                  props.onSelectClub(club);
                }}
                style={styles.teamPickerCard}
              >
                <View style={styles.teamPickerCopy}>
                  <Text style={styles.teamPickerName}>{club.name}</Text>
                  <Text style={styles.teamPickerMeta}>{formatClubMeta(club)}</Text>
                  <Text style={styles.teamPickerBody}>{club.description}</Text>
                </View>
                <Text style={styles.teamPickerAction}>Open</Text>
              </Pressable>
            ))
          ) : (
            <StatusPanel title="No coach teams yet" body="Join or create a team before using coach mode." />
          )}
        </ScrollView>
      );
    }

    const actionPanel =
      props.coachActionMode === "actions" ? (
        <View style={styles.coachActionSheet}>
          <ActionButton label="Create Group" onPress={() => props.onSelectCoachActionMode("group")} />
          <ActionButton label="Schedule Event" onPress={() => props.onSelectCoachActionMode("event")} tone="secondary" />
          <ActionButton label="Invite Athlete" onPress={() => props.onSelectCoachActionMode("invite")} tone="secondary" />
          <ActionButton
            label="Assign Workout"
            onPress={() => props.onSelectCoachActionMode("assignment")}
            tone="secondary"
          />
        </View>
      ) : props.coachActionMode === "group" ? (
        <View style={styles.coachActionSheet}>
          <Text style={styles.actionSheetTitle}>Create Group</Text>
          <TextInput
            value={props.coachGroupDraftName}
            onChangeText={props.onChangeCoachGroupDraftName}
            placeholder="New group or subgroup"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <View style={styles.actions}>
            <ActionButton
              label={`Parent: ${
                props.coachGroupDraftParentId
                  ? props.coachGroups.find((group) => group.id === props.coachGroupDraftParentId)?.label ?? "Top Level"
                  : "Top Level"
              }`}
              onPress={props.onCycleCoachGroupDraftParent}
              tone="secondary"
            />
            <ActionButton label="Save Group" onPress={props.onCreateCoachGroup} />
          </View>
        </View>
      ) : props.coachActionMode === "invite" ? (
        <View style={styles.coachActionSheet}>
          <Text style={styles.actionSheetTitle}>Invite Athlete</Text>
          <TextInput
            value={props.coachInviteName}
            onChangeText={props.onChangeCoachInviteName}
            placeholder="Athlete name"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <TextInput
            value={props.coachInviteContact}
            onChangeText={props.onChangeCoachInviteContact}
            placeholder="Email or phone"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <View style={styles.selectorCard}>
            <Text style={styles.selectorTitle}>Add to Groups</Text>
            <View style={styles.selectorWrap}>
              {props.coachGroups.length ? (
                props.coachGroups.map((group) => {
                  const isSelected = props.coachInviteGroupIds.includes(group.id);
                  return (
                    <Pressable
                      key={group.id}
                      accessibilityRole="button"
                      onPress={() => props.onToggleCoachInviteGroup(group.id)}
                      style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                    >
                      <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                        {group.label}
                      </Text>
                    </Pressable>
                  );
                })
              ) : (
                <Text style={styles.emptyState}>No groups created yet.</Text>
              )}
            </View>
          </View>
          <ActionButton label="Send Invite" onPress={props.onCreateCoachInvite} />
        </View>
      ) : props.coachActionMode === "event" ? (
        <View style={styles.coachActionSheet}>
          <Text style={styles.actionSheetTitle}>Schedule Event</Text>
          <CreateEventCard
            disabled={props.isEventSaving}
            distanceKm={props.eventDistanceKm}
            onChangeDistanceKm={props.onChangeEventDistanceKm}
            onChangeScheduledAt={props.onChangeEventScheduledAt}
            onChangeTitle={props.onChangeEventTitle}
            onSubmit={props.onCreateEvent}
            scheduledAt={props.eventScheduledAt}
            title={props.eventTitle}
          />
        </View>
      ) : props.coachActionMode === "assignment" ? (
        <View style={styles.coachActionSheet}>
          <Text style={styles.actionSheetTitle}>Assign Workout</Text>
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
            style={[styles.input, styles.multilineInput]}
          />
          <TextInput
            value={props.coachAssignmentDueAt}
            onChangeText={props.onChangeCoachAssignmentDueAt}
            placeholder="Due at"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <View style={styles.actions}>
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
        </View>
      ) : props.coachActionMode === "assignmentTargets" ? (
        <View style={styles.coachActionSheet}>
          <View style={styles.confirmationHeader}>
            <Text style={styles.actionSheetTitle}>Confirm Assignment</Text>
            <Pressable accessibilityRole="button" onPress={props.onCreateCoachAssignment} style={styles.confirmButton}>
              <Ionicons color="#FFF7ED" name="checkmark" size={18} />
            </Pressable>
          </View>
          <Text style={styles.coachSectionBody}>
            {formatCoachSelectionSummary(props.coachAssignmentTargetSelection, props.coachGroups, props.coachRosterMembers)}
          </Text>
          <View style={styles.selectorCard}>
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
          </View>
          <View style={styles.selectorCard}>
            <Pressable
              accessibilityRole="button"
              onPress={() => props.onToggleCoachAssignmentExpandedSection("groups")}
              style={styles.expandHeader}
            >
              <Text style={styles.selectorTitle}>Groups</Text>
              <Text style={styles.expandLabel}>{props.coachAssignmentExpandedSections.groups ? "Hide" : "Show"}</Text>
            </Pressable>
            {props.coachAssignmentExpandedSections.groups ? (
              <View style={styles.selectorWrap}>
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
          </View>
          <View style={styles.selectorCard}>
            <Pressable
              accessibilityRole="button"
              onPress={() => props.onToggleCoachAssignmentExpandedSection("members")}
              style={styles.expandHeader}
            >
              <Text style={styles.selectorTitle}>Athletes</Text>
              <Text style={styles.expandLabel}>{props.coachAssignmentExpandedSections.members ? "Hide" : "Show"}</Text>
            </Pressable>
            {props.coachAssignmentExpandedSections.members ? (
              <View style={styles.selectorWrap}>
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
          </View>
        </View>
      ) : null;

    if (showOverviewLoading) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Team Hub</Text>
          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <Text style={styles.heroEyebrow}>Selected Team</Text>
              <LoadingSkeleton height={28} width="62%" />
              <LoadingSkeleton height={14} width="38%" />
            </View>
            <LoadingSkeleton height={14} width="88%" />
            <View style={styles.focusGrid}>
              {[0, 1, 2].map((index) => (
                <View key={index} style={styles.focusCard}>
                  <LoadingSkeleton height={10} width="46%" />
                  <LoadingSkeleton height={24} width="54%" />
                  <LoadingSkeleton height={12} width="66%" />
                </View>
              ))}
            </View>
          </View>
          <View style={styles.coachCard}>
            <LoadingSkeleton height={14} width="34%" />
            <LoadingSkeleton height={12} width="78%" />
            <View style={styles.stack}>
              {[0, 1, 2].map((index) => (
                <View key={index} style={styles.inviteCard}>
                  <LoadingSkeleton height={16} width="42%" />
                  <LoadingSkeleton height={12} width="74%" />
                  <LoadingSkeleton height={38} width="44%" />
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      );
    }

    if (selectedCoachAthlete) {
      if (selectedCoachActivity) {
        return (
          <ScrollView contentContainerStyle={styles.content}>
            <ActionButton
              label={`Back to ${selectedCoachAthlete.displayName}`}
              onPress={() => setSelectedCoachActivityId(null)}
              tone="secondary"
            />
            <ActivityDetailCard
              title={selectedCoachActivity.title}
              providerLabel={selectedCoachActivity.provider.toUpperCase()}
              startedAtLabel={formatActivityStartedAt(selectedCoachActivity.startedAt)}
              sportType={selectedCoachActivity.sportType}
              summary={`Coach-side synced workload view for ${selectedCoachAthlete.displayName}.`}
              metrics={[
                {
                  label: "Distance",
                  value: formatActivityDistance(selectedCoachActivity.distanceMeters),
                  detail: "Imported from connected activity data"
                },
                {
                  label: "Pace",
                  value: formatActivityPace(selectedCoachActivity.averagePaceSecondsPerKm)
                },
                {
                  label: "Moving Time",
                  value: formatDuration(selectedCoachActivity.movingTimeSeconds)
                },
                {
                  label: "Elapsed",
                  value: formatDuration(selectedCoachActivity.elapsedTimeSeconds)
                },
                {
                  label: "Elevation",
                  value: `${selectedCoachActivity.elevationGainMeters} m`
                },
                {
                  label: "Avg HR",
                  value: selectedCoachActivity.averageHeartRate ? `${selectedCoachActivity.averageHeartRate} bpm` : "N/A"
                },
                {
                  label: "Visibility",
                  value: formatActivityVisibility(selectedCoachActivity.visibility)
                }
              ]}
            />
          </ScrollView>
        );
      }

      return (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.detailHeader}>
            <ActionButton
              label="Back to Roster"
              onPress={() => {
                setSelectedCoachAthleteId(null);
                setSelectedCoachActivityId(null);
              }}
              tone="secondary"
            />
          </View>
          <View style={styles.athleteHeroCard}>
            <Text style={styles.athleteHeroName}>{selectedCoachAthlete.displayName}</Text>
            <Text style={styles.athleteHeroMeta}>{selectedCoachAthlete.weeklyMileageMiles} mi this week</Text>
            <Text style={styles.athleteHeroMeta}>{selectedCoachAthlete.homeCity}</Text>
            <Text style={styles.athleteHeroMeta}>
              {formatCoachDisciplineRole(selectedCoachAthlete.discipline)}
              {selectedCoachAthlete.groupLabels.length ? ` | ${selectedCoachAthlete.groupLabels.join(", ")}` : " | No groups"}
            </Text>
          </View>
          <View style={styles.focusGrid}>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Assignments</Text>
              <Text style={styles.focusValue}>{selectedCoachAthleteAssignments.length}</Text>
              <Text style={styles.focusMeta}>active on this athlete</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Completed</Text>
              <Text style={styles.focusValue}>{selectedCoachAthleteCompletedAssignments}</Text>
              <Text style={styles.focusMeta}>tracked submissions</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Groups</Text>
              <Text style={styles.focusValue}>{selectedCoachAthlete.groupLabels.length || 0}</Text>
              <Text style={styles.focusMeta}>current placements</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Events</Text>
              <Text style={styles.focusValue}>{selectedCoachAthleteAttendedEvents.length}</Text>
              <Text style={styles.focusMeta}>RSVP-attended this cycle</Text>
            </View>
          </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Group Placement</Text>
            <Text style={styles.coachSectionBody}>
              Add this athlete to as many groups as you need, or tap again to remove them from one.
            </Text>
            <View style={styles.selectorWrap}>
              {props.coachGroups.map((group) => {
                const isSelected = selectedCoachAthlete.groupIds.includes(group.id);
                return (
                  <Pressable
                    key={group.id}
                    accessibilityRole="button"
                    onPress={() => props.onToggleMemberGroup(selectedCoachAthlete.userId, group.id)}
                    style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                      {group.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Athlete Profile</Text>
            <Text style={styles.coachSectionBody}>
              This is the coach roster page for notes, groups, and assignment context.
            </Text>
            <Text style={styles.inlineMetaText}>Discipline focus: {formatCoachDisciplineRole(selectedCoachAthlete.discipline)}</Text>
            <Text style={styles.inlineMetaText}>Membership: {selectedCoachAthlete.membershipRole}</Text>
            <Text style={styles.inlineMetaText}>Team: {props.selectedClub?.name ?? "Selected team"}</Text>
          </View>
            <View style={styles.coachCard}>
              <Text style={styles.coachSectionTitle}>Coach Notes</Text>
              <Text style={styles.coachSectionBody}>
                Keep quick notes here for readiness and athlete-specific reminders.
              </Text>
              {selectedCoachAthlete.coachNotesUpdatedAt ? (
                <Text style={styles.inlineMetaText}>
                  Last updated {new Date(selectedCoachAthlete.coachNotesUpdatedAt).toLocaleString()}
                  {selectedCoachAthlete.coachNotesUpdatedByLabel
                    ? ` by ${selectedCoachAthlete.coachNotesUpdatedByLabel}`
                    : ""}
                </Text>
              ) : null}
              <TextInput
                value={selectedCoachAthlete.coachNotes}
                onChangeText={(value) => props.onChangeCoachMemberNotes(selectedCoachAthlete.userId, value)}
                placeholder="Add coaching notes or next steps..."
                placeholderTextColor="#64748B"
                multiline
                style={[styles.input, styles.multilineInput]}
              />
              <ActionButton
                label={props.savingCoachNotesUserId === selectedCoachAthlete.userId ? "Saving..." : "Save Notes"}
                onPress={() => props.onSaveCoachMemberNotes(selectedCoachAthlete.userId)}
                tone="secondary"
              />
            </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Recent Synced Activity</Text>
            {selectedCoachAthlete.userId === props.activeUserId ? (
              selectedCoachAthleteActivities.length ? (
                <View style={styles.stack}>
                  {selectedCoachAthleteActivities.map((activity) => (
                    <ActivityCard
                      key={`${activity.provider}-${activity.providerActivityId}`}
                      activity={activity}
                      onOpen={() => setSelectedCoachActivityId(activity.id)}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyState}>
                  No synced activity is available yet for this athlete. Connect a provider or run a sync to populate workload.
                </Text>
              )
            ) : (
              <Text style={styles.emptyState}>
                Synced activity is only available here for athletes who have connected their own provider data in this app.
              </Text>
            )}
          </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Assignment Status</Text>
            {selectedCoachAthleteNextPendingAssignment || selectedCoachAthleteNextReviewAssignment ? (
              <View style={styles.actions}>
                {selectedCoachAthleteNextPendingAssignment ? (
                  <ActionButton
                    label="Open Next Pending"
                    onPress={() => props.onOpenCoachAssignment(selectedCoachAthleteNextPendingAssignment.id)}
                    tone="secondary"
                  />
                ) : null}
                {selectedCoachAthleteNextReviewAssignment ? (
                  <ActionButton
                    label="Open Next Review"
                    onPress={() => props.onOpenCoachAssignment(selectedCoachAthleteNextReviewAssignment.id)}
                    tone="secondary"
                  />
                ) : null}
              </View>
            ) : null}
            {selectedCoachAthleteAssignments.length ? (
              <View style={styles.stack}>
                {selectedCoachAthleteAssignments.slice(0, 4).map((assignment) => (
                  <View key={assignment.id} style={styles.assignmentSnapshotCard}>
                    <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                    <Text style={styles.assignmentMeta}>
                      {assignment.submissionSummary
                        ? assignment.submissionSummary.status.replace("_", " ")
                        : "assigned"}{" "}
                      | Due {new Date(assignment.dueAt).toLocaleDateString()}
                    </Text>
                    <Text style={styles.note}>
                      {assignment.submissionSummary?.coachReviewNote?.trim()
                        ? assignment.submissionSummary.coachReviewNote
                        : assignment.description?.trim()
                          ? assignment.description
                          : assignment.submissionSummary?.status === "reviewed"
                            ? `${selectedCoachAthlete.displayName} has a reviewed submission on this assignment.`
                            : assignment.submissionSummary?.status === "submitted"
                              ? `${selectedCoachAthlete.displayName} submitted work that is waiting on coach review.`
                              : `${selectedCoachAthlete.displayName} is targeted through team, group, or direct assignment selection.`}
                    </Text>
                    <ActionButton
                      label="Open Assignment"
                      onPress={() => props.onOpenCoachAssignment(assignment.id)}
                      tone="secondary"
                    />
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyState}>This athlete is not in any active preview assignments yet.</Text>
            )}
          </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Attendance & Follow-through</Text>
            <Text style={styles.coachSectionBody}>
              Status across assignments, event RSVPs, and team participation.
            </Text>
            <Text style={styles.inlineMetaText}>Roster state: Active member</Text>
            <Text style={styles.inlineMetaText}>
              Assignment completion: {selectedCoachAthleteCompletedAssignments}/{selectedCoachAthleteAssignments.length || 0}
            </Text>
            <Text style={styles.inlineMetaText}>
              Attended events: {selectedCoachAthleteAttendedEvents.length}
            </Text>
            <Text style={styles.inlineMetaText}>
              Next event RSVP: {selectedCoachAthleteUpcomingEvent
                ? `${formatCoachAttendanceStatus(selectedCoachAthleteUpcomingAttendanceStatus, selectedCoachAthleteHasUpcomingRsvp)} for ${selectedCoachAthleteUpcomingEvent.title} on ${new Date(selectedCoachAthleteUpcomingEvent.scheduledAt).toLocaleDateString()}`
                : "No upcoming team event"}
            </Text>
            {selectedCoachAthleteUpcomingEvent && formatCoachAttendanceMeta(selectedCoachAthleteUpcomingAttendanceMeta) ? (
              <Text style={styles.inlineMetaText}>
                {formatCoachAttendanceMeta(selectedCoachAthleteUpcomingAttendanceMeta)}
              </Text>
            ) : null}
            <Text style={styles.inlineMetaText}>
              Pending team invites: {props.coachPendingInvites.length}
            </Text>
            {selectedCoachAthleteUpcomingEvent ? (
              <ActionButton
                label={`Cycle Next Event Status: ${formatCoachAttendanceStatus(selectedCoachAthleteUpcomingAttendanceStatus, selectedCoachAthleteHasUpcomingRsvp)}`}
                onPress={() => props.onCycleCoachAttendanceStatus(selectedCoachAthleteUpcomingEvent.id, selectedCoachAthlete.userId)}
                tone="secondary"
              />
            ) : null}
          </View>
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Team Context</Text>
            <Text style={styles.coachSectionBody}>
              Use this summary before moving back into roster filters or assignment creation.
            </Text>
            <Text style={styles.inlineMetaText}>
              Next team event: {nextClubEvent ? `${nextClubEvent.title} on ${new Date(nextClubEvent.scheduledAt).toLocaleDateString()}` : "No event scheduled"}
            </Text>
            <Text style={styles.inlineMetaText}>Team roster size: {props.coachRosterMembers.length}</Text>
            <Text style={styles.inlineMetaText}>Pending invites for team: {props.coachPendingInvites.length}</Text>
          </View>
        </ScrollView>
      );
    }

    if (selectedEvent) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <ActionButton label="Back to Events" onPress={() => setSelectedEventId(null)} tone="secondary" />
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>{selectedEvent.title}</Text>
            <Text style={styles.coachSectionBody}>
              {new Date(selectedEvent.scheduledAt).toLocaleString()} | {selectedEvent.distanceKm} km | {selectedEvent.surface}
            </Text>
            <Text style={styles.inlineMetaText}>
              RSVPs: {selectedEvent.attendeeCount ?? (props.eventAttendees[selectedEvent.id] ?? []).length}
            </Text>
            <View style={styles.selectorWrap}>
              {(props.eventAttendees[selectedEvent.id] ?? []).length ? (
                (props.eventAttendees[selectedEvent.id] ?? []).map((attendee) => (
                  <View key={attendee.userId} style={styles.selectionChip}>
                    <Text style={styles.selectionChipText}>{attendee.displayName}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyState}>No RSVPs yet.</Text>
              )}
            </View>
            <ActionButton
              label={props.myRsvpEventIds.includes(selectedEvent.id) ? "Cancel RSVP" : "RSVP"}
              onPress={() => props.onToggleRsvp(selectedEvent.id)}
              tone={props.myRsvpEventIds.includes(selectedEvent.id) ? "secondary" : "primary"}
            />
            {props.isSelectedClubOwner ? (
              <ActionButton label="Delete Meet" onPress={() => props.onDeleteEvent(selectedEvent.id)} tone="secondary" />
            ) : null}
          </View>
        </ScrollView>
      );
    }

    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.detailHeader}>
          {props.myClubs.length > 1 ? (
            <ActionButton label="Back to Teams" onPress={props.onBackToCoachTeams} tone="secondary" />
          ) : null}
        </View>
        {actionPanel}
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>Coach Hub</Text>
            <Text style={styles.heroTitle}>{props.selectedClub.name}</Text>
            <Text style={styles.heroMeta}>{formatClubMeta(props.selectedClub)}</Text>
          </View>
          <Text style={styles.heroBody}>
            Open any athlete for a focused profile page, then use groups, invites, events, and assignments from the action menu.
          </Text>
          <View style={styles.focusGrid}>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Roster</Text>
              <Text style={styles.focusValue}>{props.coachRosterMembers.length}</Text>
              <Text style={styles.focusMeta}>athletes on this team</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Next Event</Text>
              <Text style={styles.focusValue}>{nextClubEvent ? nextClubEvent.title : "No event"}</Text>
              <Text style={styles.focusMeta}>
                {nextClubEvent ? new Date(nextClubEvent.scheduledAt).toLocaleDateString() : "Schedule one from actions"}
              </Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Pending Invites</Text>
              <Text style={styles.focusValue}>{props.coachPendingInvites.length}</Text>
              <Text style={styles.focusMeta}>awaiting response</Text>
            </View>
          </View>
        </View>
        <View style={styles.coachCard}>
          <Text style={styles.coachSectionTitle}>Roster Filters</Text>
          <TextInput
            value={coachRosterSearch}
            onChangeText={setCoachRosterSearch}
            placeholder="Search athletes, city, discipline, or group"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <View style={styles.selectorWrap}>
            {([
              ["all", "All"],
              ["pending", "Needs Attention"],
              ["reviewed", "Fully Reviewed"],
              ["attendance", "Attendance Attention"]
            ] as const).map(([value, label]) => {
              const isSelected = coachRosterFollowUpFilter === value;

              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  onPress={() => setCoachRosterFollowUpFilter(value)}
                  style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                >
                  <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.actions}>
            <ActionButton
              label={`Role: ${formatCoachDisciplineRole(props.coachRoleFilter)}`}
              onPress={props.onCycleCoachRoleFilter}
              tone="secondary"
            />
            <ActionButton
              label={`Group: ${formatCoachGroupFilter(props.coachGroupFilter, props.coachGroups)}`}
              onPress={props.onCycleCoachGroupFilter}
              tone="secondary"
            />
            <ActionButton
              label="Reset"
              onPress={() => {
                props.onResetCoachFilters();
                setCoachRosterSearch("");
                setCoachRosterFollowUpFilter("all");
              }}
              tone="secondary"
            />
          </View>
        </View>
        <View style={styles.coachRosterCard}>
          <Text style={styles.coachSectionTitle}>Athletes</Text>
          <Text style={styles.coachSectionBody}>
            {visibleCoachRosterMembers.length} of {props.coachRosterMembers.length} athletes shown.
          </Text>
          {visibleCoachRosterMembers.length ? (
            visibleCoachRosterMembers.map((member) => {
              const workflow = coachRosterWorkflowByUserId[member.userId];

              return (
              <View key={member.userId} style={styles.rosterCard}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSelectedCoachAthleteId(member.userId);
                  }}
                  style={styles.rosterRowMain}
                >
                  <Text style={styles.rosterRowName}>{member.displayName}</Text>
                  <Text style={styles.rosterRowMeta}>{member.weeklyMileageMiles} mi this week</Text>
                  <Text style={styles.rosterRowMeta}>
                    {formatCoachDisciplineRole(member.discipline)}
                    {member.groupLabels.length ? ` | ${member.groupLabels.join(", ")}` : ""}
                  </Text>
                </Pressable>
                <View style={styles.selectorWrap}>
                  <View style={styles.miniSelectionChip}>
                    <Text style={styles.miniSelectionChipText}>
                      {workflow.pendingCount} need attention
                    </Text>
                  </View>
                  <View style={styles.miniSelectionChip}>
                    <Text style={styles.miniSelectionChipText}>
                      {workflow.reviewedCount} reviewed
                    </Text>
                  </View>
                  <View style={styles.miniSelectionChip}>
                    <Text style={styles.miniSelectionChipText}>
                      Next event: {workflow.nextEventStatusLabel}
                    </Text>
                  </View>
                </View>
                <View style={styles.selectorWrap}>
                  {props.coachGroups.map((group) => {
                    const isSelected = member.groupIds.includes(group.id);
                    return (
                      <Pressable
                        key={group.id}
                        accessibilityRole="button"
                        onPress={() => props.onToggleMemberGroup(member.userId, group.id)}
                        style={[styles.miniSelectionChip, isSelected ? styles.selectionChipActive : null]}
                      >
                        <Text style={[styles.miniSelectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                          {group.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <ActionButton
                  label="Open Athlete"
                  onPress={() => {
                    setSelectedCoachAthleteId(member.userId);
                  }}
                  tone="secondary"
                />
              </View>
            );
            })
          ) : (
            <Text style={styles.emptyState}>No athletes match the active coach filters.</Text>
          )}
        </View>
        {props.clubEvents.length ? (
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Schedule</Text>
            <Text style={styles.coachSectionBody}>
              Split the schedule into upcoming and past views, then search by title or date before opening a focused event page.
            </Text>
            <View style={styles.focusGrid}>
              <View style={styles.focusCard}>
                <Text style={styles.focusLabel}>Upcoming</Text>
                <Text style={styles.focusValue}>{eventSummary.upcoming}</Text>
                <Text style={styles.focusMeta}>future team events</Text>
              </View>
              <View style={styles.focusCard}>
                <Text style={styles.focusLabel}>Past</Text>
                <Text style={styles.focusValue}>{eventSummary.past}</Text>
                <Text style={styles.focusMeta}>completed sessions</Text>
              </View>
            </View>
            <TextInput
              value={eventSearch}
              onChangeText={setEventSearch}
              placeholder="Search events by title, surface, or date"
              placeholderTextColor="#64748B"
              style={styles.input}
            />
            <View style={styles.selectorWrap}>
              {([
                ["upcoming", "Upcoming"],
                ["past", "Past"],
                ["all", "All"]
              ] as const).map(([value, label]) => {
                const isSelected = eventFilter === value;

                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    onPress={() => setEventFilter(value)}
                    style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                  >
                    <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.coachSectionBody}>
              {visibleClubEvents.length} of {props.clubEvents.length} events shown.
            </Text>
            {visibleClubEvents.length ? visibleClubEvents.map((event) => (
              <View key={event.id} style={styles.stack}>
                <EventCard
                  attendees={props.eventAttendees[event.id] ?? []}
                  attending={props.myRsvpEventIds.includes(event.id)}
                  event={event}
                  onToggleRsvp={() => props.onToggleRsvp(event.id)}
                  onOpen={() => setSelectedEventId(event.id)}
                />
                {props.isSelectedClubOwner ? (
                  <ActionButton label="Delete Meet" onPress={() => props.onDeleteEvent(event.id)} tone="secondary" />
                ) : null}
              </View>
            )) : (
              <StatusPanel title="No events in this view" body="Adjust the schedule filter or search to surface another event." />
            )}
          </View>
        ) : null}
        <View style={styles.coachCard}>
          <Text style={styles.coachSectionTitle}>Team Management</Text>
          <MemberListCard
            activeUserId={props.activeUserId}
            members={props.clubMembers}
            onRemoveMember={props.onRemoveMember}
            onTransferOwnership={props.onTransferOwnership}
            ownerUserId={props.selectedClub.ownerId}
          />
        </View>
        {props.coachPendingInvites.length ? (
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Pending Invites</Text>
            {props.coachPendingInvites.map((invite) => (
              <View key={invite.id} style={styles.inviteCard}>
                <Text style={styles.rosterRowName}>{invite.athleteName}</Text>
                <Text style={styles.rosterRowMeta}>{invite.contact}</Text>
                <Text style={styles.rosterRowMeta}>
                  {invite.groupLabels.length ? `Groups: ${invite.groupLabels.join(", ")}` : "Team default"}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    );
  }

  if (selectedEvent) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ActionButton label="Back to Team Hub" onPress={() => setSelectedEventId(null)} tone="secondary" />
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>Event Detail</Text>
            <Text style={styles.heroTitle}>{selectedEvent.title}</Text>
            <Text style={styles.heroMeta}>{props.selectedClub?.name ?? "Selected team"}</Text>
          </View>
          <Text style={styles.heroBody}>{formatEventSummary(selectedEvent)}</Text>
          <View style={styles.focusGrid}>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Distance</Text>
              <Text style={styles.focusValue}>{selectedEvent.distanceKm} km</Text>
              <Text style={styles.focusMeta}>planned route</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Surface</Text>
              <Text style={styles.focusValue}>{selectedEvent.surface}</Text>
              <Text style={styles.focusMeta}>training context</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Attendees</Text>
              <Text style={styles.focusValue}>
                {selectedEvent.attendeeCount ?? (props.eventAttendees[selectedEvent.id] ?? []).length}
              </Text>
              <Text style={styles.focusMeta}>current RSVPs</Text>
            </View>
          </View>
        </View>
        <View style={styles.coachCard}>
          <Text style={styles.coachSectionTitle}>Rostered Attendees</Text>
          {(props.eventAttendees[selectedEvent.id] ?? []).length ? (
            <View style={styles.selectorWrap}>
              {(props.eventAttendees[selectedEvent.id] ?? []).map((attendee) => (
                <View key={attendee.userId} style={styles.selectionChip}>
                  <Text style={styles.selectionChipText}>{attendee.displayName}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyState}>No one has RSVP'd yet.</Text>
          )}
        </View>
        {props.isSelectedClubOwner ? (
          <View style={styles.coachCard}>
            <Text style={styles.coachSectionTitle}>Attendance Sheet</Text>
            <Text style={styles.coachSectionBody}>
              Cycle each athlete through confirmed, absent, excused, or back to an unmarked state.
            </Text>
            <View style={styles.actions}>
              <ActionButton
                label="Confirm RSVPs"
                onPress={() =>
                  props.onBulkSetCoachAttendanceStatus(
                    selectedEvent.id,
                    (props.eventAttendees[selectedEvent.id] ?? []).map((attendee) => attendee.userId),
                    "confirmed"
                  )
                }
                tone="secondary"
              />
              <ActionButton
                label="Mark All Absent"
                onPress={() =>
                  props.onBulkSetCoachAttendanceStatus(
                    selectedEvent.id,
                    props.coachRosterMembers.map((member) => member.userId),
                    "absent"
                  )
                }
                tone="secondary"
              />
              <ActionButton
                label="Clear Marks"
                onPress={() =>
                  props.onBulkSetCoachAttendanceStatus(
                    selectedEvent.id,
                    props.coachRosterMembers.map((member) => member.userId),
                    null
                  )
                }
                tone="secondary"
              />
            </View>
            <View style={styles.stack}>
              {props.coachRosterMembers.map((member) => {
                const hasRsvp = (props.eventAttendees[selectedEvent.id] ?? []).some(
                  (attendee) => attendee.userId === member.userId
                );
                const attendanceStatus = props.coachAttendanceStatuses[
                  getCoachAttendanceKey(selectedEvent.id, member.userId)
                ];
                const attendanceMeta = props.coachAttendanceMetadata[
                  getCoachAttendanceKey(selectedEvent.id, member.userId)
                ];
                return (
                  <View key={`${selectedEvent.id}-${member.userId}`} style={styles.inviteCard}>
                    <Text style={styles.rosterRowName}>{member.displayName}</Text>
                    <Text style={styles.rosterRowMeta}>
                      {hasRsvp ? "RSVP received" : "No RSVP"} | {member.groupLabels.length ? member.groupLabels.join(", ") : "No groups"}
                    </Text>
                    <Text style={styles.inlineMetaText}>
                      Status: {formatCoachAttendanceStatus(attendanceStatus, hasRsvp)}
                    </Text>
                    {formatCoachAttendanceMeta(attendanceMeta) ? (
                      <Text style={styles.inlineMetaText}>
                        {formatCoachAttendanceMeta(attendanceMeta)}
                      </Text>
                    ) : null}
                    <ActionButton
                      label={`Cycle Status: ${formatCoachAttendanceStatus(attendanceStatus, hasRsvp)}`}
                      onPress={() => props.onCycleCoachAttendanceStatus(selectedEvent.id, member.userId)}
                      tone="secondary"
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
        <View style={styles.actions}>
          <ActionButton
            label={props.myRsvpEventIds.includes(selectedEvent.id) ? "Cancel RSVP" : "RSVP"}
            onPress={() => props.onToggleRsvp(selectedEvent.id)}
            tone={props.myRsvpEventIds.includes(selectedEvent.id) ? "secondary" : "primary"}
          />
          {props.isSelectedClubOwner ? (
            <ActionButton label="Delete Meet" onPress={() => props.onDeleteEvent(selectedEvent.id)} tone="secondary" />
          ) : null}
        </View>
      </ScrollView>
    );
  }

  if (selectedClubMember) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ActionButton label="Back to Roster" onPress={() => setSelectedClubMemberId(null)} tone="secondary" />
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>Teammate Profile</Text>
            <Text style={styles.heroTitle}>{selectedClubMember.displayName}</Text>
            <Text style={styles.heroMeta}>{props.selectedClub?.name ?? "Selected team"}</Text>
          </View>
          <Text style={styles.heroBody}>
            {selectedClubMember.userId === props.activeUserId
              ? "This is your current team profile inside the selected club."
              : "Use this page as the roster detail view for your selected team."}
          </Text>
          <View style={styles.focusGrid}>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Home City</Text>
              <Text style={styles.focusValue}>{selectedClubMember.homeCity || "Unknown"}</Text>
              <Text style={styles.focusMeta}>reported hometown</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Role</Text>
              <Text style={styles.focusValue}>{selectedClubMember.role === "owner" ? "Owner" : "Member"}</Text>
              <Text style={styles.focusMeta}>team permission level</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Joined</Text>
              <Text style={styles.focusValue}>{new Date(selectedClubMember.joinedAt).toLocaleDateString()}</Text>
              <Text style={styles.focusMeta}>membership start</Text>
            </View>
          </View>
        </View>
        <View style={styles.coachCard}>
          <Text style={styles.coachSectionTitle}>Roster Context</Text>
          <Text style={styles.coachSectionBody}>
            {selectedClubMember.userId === props.activeUserId
              ? "You are viewing your own team membership record."
              : `${selectedClubMember.displayName} appears on the active roster for ${props.selectedClub?.name ?? "this team"}.`}
          </Text>
          <Text style={styles.inlineMetaText}>Team: {props.selectedClub?.name ?? "Selected team"}</Text>
          <Text style={styles.inlineMetaText}>Member count: {selectedClubMemberCount}</Text>
        </View>
      </ScrollView>
    );
  }

  if (showOverviewLoading) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Team Hub</Text>
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>Selected Team</Text>
            <LoadingSkeleton height={28} width="62%" />
            <LoadingSkeleton height={14} width="38%" />
          </View>
          <LoadingSkeleton height={14} width="88%" />
          <View style={styles.focusGrid}>
            {[0, 1, 2].map((index) => (
              <View key={index} style={styles.focusCard}>
                <LoadingSkeleton height={10} width="46%" />
                <LoadingSkeleton height={24} width="54%" />
                <LoadingSkeleton height={12} width="66%" />
              </View>
            ))}
          </View>
        </View>
        <View style={styles.sectionCard}>
          <LoadingSkeleton height={14} width="28%" />
          <LoadingSkeleton height={12} width="72%" />
          <View style={styles.stack}>
            {[0, 1, 2].map((index) => (
              <View key={index} style={styles.inviteCard}>
                <LoadingSkeleton height={16} width="42%" />
                <LoadingSkeleton height={12} width="74%" />
                <LoadingSkeleton height={38} width="44%" />
              </View>
            ))}
          </View>
        </View>
        <View style={styles.sectionCard}>
          <LoadingSkeleton height={14} width="32%" />
          <LoadingSkeleton height={44} />
          <LoadingSkeleton height={44} width="82%" />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Team Hub</Text>
      {props.selectedClub ? (
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>Selected Team</Text>
            <Text style={styles.heroTitle}>{props.selectedClub.name}</Text>
            <Text style={styles.heroMeta}>{formatClubMeta(props.selectedClub)}</Text>
          </View>
          <Text style={styles.heroBody}>{props.selectedClub.description}</Text>
          <View style={styles.focusGrid}>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Roster</Text>
              <Text style={styles.focusValue}>{selectedClubMemberCount}</Text>
              <Text style={styles.focusMeta}>athletes on this team</Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Next Event</Text>
              <Text style={styles.focusValue}>{nextClubEvent ? nextClubEvent.title : "No event"}</Text>
              <Text style={styles.focusMeta}>
                {nextClubEvent ? new Date(nextClubEvent.scheduledAt).toLocaleDateString() : "Create one below"}
              </Text>
            </View>
            <View style={styles.focusCard}>
              <Text style={styles.focusLabel}>Your Role</Text>
              <Text style={styles.focusValue}>{props.isSelectedClubOwner ? "Owner" : "Member"}</Text>
              <Text style={styles.focusMeta}>team access level</Text>
            </View>
          </View>
          <View style={styles.actions}>
            {props.isSelectedClubOwner ? (
              <>
                <ActionButton label="Update Selected Team" onPress={props.onSaveClub} tone="secondary" />
                <ActionButton label="Delete Team" onPress={props.onLeaveOrDeleteClub} tone="secondary" />
              </>
            ) : (
              <ActionButton label="Leave Team" onPress={props.onLeaveOrDeleteClub} tone="secondary" />
            )}
          </View>
        </View>
      ) : !props.myClubs.length && recommendedClub ? (
        <StatusPanel
          title="Quick Start"
          body={`Join ${recommendedClub.name} to unlock coach assignments, team chat, and demo activity for previewing the app.`}
        />
      ) : null}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Your Teams</Text>
        <Text style={styles.sectionBody}>
          Select a primary team to manage its roster, schedule, and team-specific activity.
        </Text>
        {props.myClubs.length ? (
          props.myClubs.map((club) => (
            <View key={`mine-${club.id}`} style={styles.stack}>
              <ClubCard club={club} />
              <ActionButton
                label={props.selectedClubId === club.id ? "Selected Team" : "Select Team"}
                onPress={() => props.onSelectClub(club)}
                tone="secondary"
              />
            </View>
          ))
        ) : (
          <StatusPanel title="No teams yet" body="Join a squad or create one to start coordinating workouts." />
        )}
      </View>
      {props.selectedClubId ? (
        <>
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Roster</Text>
            <MemberListCard
              activeUserId={props.activeUserId}
              members={props.clubMembers}
              onOpenMember={setSelectedClubMemberId}
              onRemoveMember={props.onRemoveMember}
              onTransferOwnership={props.onTransferOwnership}
              ownerUserId={props.selectedClub?.ownerId ?? null}
            />
          </View>
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Schedule</Text>
            <Text style={styles.sectionBody}>Create an event or open an existing one for a focused detail view.</Text>
            {props.clubEvents.length ? (
              <>
                <View style={styles.focusGrid}>
                  <View style={styles.focusCard}>
                    <Text style={styles.focusLabel}>Upcoming</Text>
                    <Text style={styles.focusValue}>{eventSummary.upcoming}</Text>
                    <Text style={styles.focusMeta}>future team events</Text>
                  </View>
                  <View style={styles.focusCard}>
                    <Text style={styles.focusLabel}>Past</Text>
                    <Text style={styles.focusValue}>{eventSummary.past}</Text>
                    <Text style={styles.focusMeta}>completed sessions</Text>
                  </View>
                </View>
                <TextInput
                  value={eventSearch}
                  onChangeText={setEventSearch}
                  placeholder="Search events by title, surface, or date"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <View style={styles.selectorWrap}>
                  {([
                    ["upcoming", "Upcoming"],
                    ["past", "Past"],
                    ["all", "All"]
                  ] as const).map(([value, label]) => {
                    const isSelected = eventFilter === value;

                    return (
                      <Pressable
                        key={value}
                        accessibilityRole="button"
                        onPress={() => setEventFilter(value)}
                        style={[styles.selectionChip, isSelected ? styles.selectionChipActive : null]}
                      >
                        <Text style={[styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.sectionBody}>
                  {visibleClubEvents.length} of {props.clubEvents.length} events shown.
                </Text>
              </>
            ) : null}
            <CreateEventCard
              disabled={props.isEventSaving}
              distanceKm={props.eventDistanceKm}
              onChangeDistanceKm={props.onChangeEventDistanceKm}
              onChangeScheduledAt={props.onChangeEventScheduledAt}
              onChangeTitle={props.onChangeEventTitle}
              onSubmit={props.onCreateEvent}
              scheduledAt={props.eventScheduledAt}
              title={props.eventTitle}
            />
            {props.clubEvents.length ? (
              visibleClubEvents.length ? (
                visibleClubEvents.map((event) => (
                  <View key={event.id} style={styles.stack}>
                    <EventCard
                      attendees={props.eventAttendees[event.id] ?? []}
                      attending={props.myRsvpEventIds.includes(event.id)}
                      event={event}
                      onToggleRsvp={() => props.onToggleRsvp(event.id)}
                      onOpen={() => setSelectedEventId(event.id)}
                    />
                    {props.isSelectedClubOwner ? (
                      <ActionButton label="Delete Meet" onPress={() => props.onDeleteEvent(event.id)} tone="secondary" />
                    ) : null}
                  </View>
                ))
              ) : (
                <StatusPanel title="No events in this view" body="Adjust the schedule filter or search to surface another event." />
              )
            ) : (
              <StatusPanel title="No meets scheduled" body="Create a meet or team event for the selected squad." />
            )}
          </View>
        </>
      ) : null}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Create a Team</Text>
        <CreateClubCard
          city={props.clubCity}
          description={props.clubDescription}
          disabled={props.isClubSaving}
          name={props.clubName}
          onChangeCity={props.onChangeClubCity}
          onChangeDescription={props.onChangeClubDescription}
          onChangeName={props.onChangeClubName}
          onSubmit={props.onSaveClub}
        />
      </View>
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Discover Teams</Text>
        <DiscoveryFilterCard
          city={props.discoveryCity}
          onApply={props.onApplyDiscovery}
          onChangeCity={props.onChangeDiscoveryCity}
          onChangeSearch={props.onChangeDiscoverySearch}
          onChangeSkillBand={props.onChangeDiscoverySkillBand}
          onChangeSort={props.onChangeDiscoverySort}
          onChangeWeeklyMileage={props.onChangeDiscoveryWeeklyMileage}
          onReset={props.onResetDiscovery}
          search={props.discoverySearch}
          skillBand={props.discoverySkillBand}
          sort={props.discoverySort}
          weeklyMileage={props.discoveryWeeklyMileage}
        />
        {props.clubs.length ? (
          props.clubs.map((club) => (
            <View key={club.id} style={styles.stack}>
              <ClubCard club={club} />
              {props.myClubs.some((myClub) => myClub.id === club.id) ? (
                <ActionButton
                  label={props.selectedClubId === club.id ? "Selected Team" : "Select Team"}
                  onPress={() => props.onSelectClub(club)}
                  tone="secondary"
                />
              ) : (
                <ActionButton label="Join Team" onPress={() => props.onJoinClub(club.id)} tone="secondary" />
              )}
            </View>
          ))
        ) : (
          <StatusPanel title="No teams found" body="Adjust the filters to discover more teams." />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  stack: { gap: 10 },
  actions: { gap: 10 },
  detailHeader: { gap: 10 },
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
    fontSize: 22,
    fontWeight: "800"
  },
  heroMeta: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 18
  },
  heroBody: {
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 20
  },
  focusGrid: {
    gap: 10
  },
  focusCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  focusLabel: {
    color: "#7DD3FC",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  focusValue: {
    color: "#F8FAFC",
    fontSize: 17,
    fontWeight: "800"
  },
  focusMeta: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 17
  },
  sectionCard: {
    gap: 12
  },
  sectionTitle: {
    color: "#F8FAFC",
    fontSize: 17,
    fontWeight: "800"
  },
  sectionBody: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19
  },
  teamPickerCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    padding: 16
  },
  teamPickerCopy: {
    flex: 1,
    gap: 4
  },
  teamPickerName: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  teamPickerMeta: {
    color: "#7DD3FC",
    fontSize: 12,
    lineHeight: 18
  },
  teamPickerBody: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18
  },
  teamPickerAction: {
    color: "#F97316",
    fontSize: 13,
    fontWeight: "800",
    alignSelf: "center"
  },
  coachActionSheet: {
    backgroundColor: "#111827",
    borderColor: "#F97316",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  actionSheetTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  confirmationHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  confirmButton: {
    alignItems: "center",
    backgroundColor: "#F97316",
    borderRadius: 999,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  coachCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    padding: 16
  },
  coachRosterCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  coachSectionTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  coachSectionBody: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19
  },
  selectorCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  selectorTitle: {
    color: "#E2E8F0",
    fontSize: 13,
    fontWeight: "700"
  },
  selectorWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  selectionChip: {
    backgroundColor: "#111827",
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
  selectionChipText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "700"
  },
  selectionChipTextActive: {
    color: "#FFF7ED"
  },
  miniSelectionChip: {
    backgroundColor: "#111827",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  miniSelectionChipText: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "700"
  },
  expandHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  expandLabel: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700"
  },
  rosterCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 14
  },
  rosterRowMain: {
    gap: 2
  },
  rosterRowName: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "800"
  },
  rosterRowMeta: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 17
  },
  athleteHeroCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
    padding: 18
  },
  athleteHeroName: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "800"
  },
  athleteHeroMeta: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19
  },
  inlineMetaText: {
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
  inviteCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  assignmentSnapshotCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    padding: 14
  },
  assignmentTitle: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  assignmentMeta: {
    color: "#7DD3FC",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18
  },
  note: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19
  },
  multilineInput: {
    minHeight: 86,
    textAlignVertical: "top"
  },
  emptyState: {
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 20
  }
});

