import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { AthleteDashboard, Club, ClubMemberSummary, CoachAssignment, Event, NormalizedActivity, UserProfile } from "@victorylap/domain";
import { ActivityDetailCard } from "../activities/activity-detail-card";
import { useMobileRuntimeConfig } from "../../config";
import { ActivityCard } from "../activities/activity-card";
import { ActionButton } from "../home/action-button";
import { LoadingSkeleton } from "../home/loading-skeleton";
import { StatCard } from "../home/stat-card";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
import { VitalsCard } from "./vitals-card";

type DashboardScreenProps = {
  activeUser: UserProfile | null;
  dashboard: AthleteDashboard | null;
  assignments: CoachAssignment[];
  statusMessage: string;
  sampleModeEnabled?: boolean;
  coachModeEnabled: boolean;
  selectedClub: Club | null;
  myClubs: Club[];
  clubMembers: ClubMemberSummary[];
  clubEvents: Event[];
  coachGroups: Array<{ id: string; name: string; label: string }>;
  coachPreviewAssignments: Array<{ id: string; title: string; recipientCount: number; completedAthleteNames: string[] }>;
  coachPendingInvites: Array<{ id: string; athleteName: string; contact: string; groupLabels: string[]; createdAt: string }>;
  coachInboxEntries: Array<{ id: string; title: string; detail: string }>;
  nilEnabled?: boolean;
  onConnectStrava: () => void;
  onSyncStrava: () => void;
  onOpenAssignments: () => void;
  onOpenTeamHub: () => void;
  onOpenChat: () => void;
  onOpenSocial: () => void;
  onOpenRecruiting: () => void;
  onOpenNil: () => void;
  onOpenInbox?: () => void;
  onOpenSampleGuide?: () => void;
  onResetSampleWorkspace?: () => void;
  isSyncing: boolean;
  isLoading: boolean;
};

function formatActivityDistance(distanceMeters: number): string {
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

function formatActivityStartedAt(startedAt: string): string {
  const date = new Date(startedAt);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatActivityPace(secondsPerKm: number): string {
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = secondsPerKm % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
}

function formatActivityVisibility(visibility: NormalizedActivity["visibility"]): string {
  if (visibility === "followers") {
    return "Followers";
  }
  return visibility.charAt(0).toUpperCase() + visibility.slice(1);
}

function getNextUpcomingEvent(events: Event[]): Event | null {
  const now = Date.now();
  return [...events]
    .filter((event) => !Number.isNaN(Date.parse(event.scheduledAt)))
    .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt))
    .find((event) => Date.parse(event.scheduledAt) >= now) ?? events[0] ?? null;
}

export function DashboardScreen(props: DashboardScreenProps): React.JSX.Element {
  const runtimeConfig = useMobileRuntimeConfig();
  const isReleaseVariant = runtimeConfig.isReleasePresentation;
  const nilEnabled = props.nilEnabled ?? runtimeConfig.isNilEnabled;
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const showOperationalNotes = !isReleaseVariant;
  const coachOpenAssignments = props.coachPreviewAssignments.length;
  const coachCompletedAthletes = props.coachPreviewAssignments.reduce(
    (count, assignment) => count + assignment.completedAthleteNames.length,
    0
  );
  const coachUpcomingEvent = useMemo(() => getNextUpcomingEvent(props.clubEvents), [props.clubEvents]);
  const assignmentsNeedingFollowUp = useMemo(
    () =>
      props.coachPreviewAssignments
        .map((assignment) => ({
          ...assignment,
          remainingCount: Math.max(assignment.recipientCount - assignment.completedAthleteNames.length, 0)
        }))
        .filter((assignment) => assignment.remainingCount > 0)
        .sort((left, right) => right.remainingCount - left.remainingCount),
    [props.coachPreviewAssignments]
  );
  const recentCoachInvites = useMemo(
    () =>
      [...props.coachPendingInvites]
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
        .slice(0, 3),
    [props.coachPendingInvites]
  );
  const priorityAssignment = [...props.assignments]
    .filter((assignment) => assignment.status === "assigned")
    .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())[0];
  const isDueToday = priorityAssignment
    ? new Date(priorityAssignment.dueAt).toDateString() === new Date().toDateString()
    : false;
  const nextEvent = props.dashboard?.nextEvent ?? null;
  const selectedActivity = useMemo(
    () => props.dashboard?.recentActivities.find((activity) => activity.id === selectedActivityId) ?? null,
    [props.dashboard?.recentActivities, selectedActivityId]
  );
  const showDemoHighlights = props.sampleModeEnabled || !isReleaseVariant;
  const loadingOverview = (
    <>
      <SectionCard title="Today" subtitle="Refreshing dashboard data.">
        <View style={styles.stack}>
          <LoadingSkeleton height={16} width="34%" />
          <LoadingSkeleton height={28} width="72%" />
          <LoadingSkeleton height={14} width="56%" />
          <View style={styles.focusGrid}>
            {[0, 1].map((index) => (
              <View key={index} style={styles.focusCard}>
                <LoadingSkeleton height={10} width="38%" />
                <LoadingSkeleton height={24} width="84%" />
                <LoadingSkeleton height={12} width="64%" />
              </View>
            ))}
          </View>
        </View>
      </SectionCard>
      <SectionCard title="Snapshots" subtitle="Refreshing assignments, inbox, and event summaries.">
        <View style={styles.stack}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.assignmentSnapshotCard}>
              <LoadingSkeleton height={12} width="24%" />
              <LoadingSkeleton height={20} width="78%" />
              <LoadingSkeleton height={12} width="58%" />
            </View>
          ))}
        </View>
      </SectionCard>
      <SectionCard title="Training Sync" subtitle="Recent activity and progress will appear when refresh completes.">
        <View style={styles.stack}>
          <LoadingSkeleton height={42} />
          <LoadingSkeleton height={42} width="76%" />
        </View>
      </SectionCard>
    </>
  );

  if (props.coachModeEnabled) {
    if (props.isLoading) {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>Coach Hub</Text>
            <Text style={styles.title}>
            {props.selectedClub ? props.selectedClub.name : "Loading team overview..."}
            </Text>
            <Text style={styles.subtitle}>Refreshing roster, assignments, and team details.</Text>
          </View>
          {loadingOverview}
        </ScrollView>
      );
    }

    const coachStatPalette = [
      {
        label: "Roster",
        value: String(props.clubMembers.length),
        detail: props.clubMembers.length === 1 ? "athlete" : "athletes",
        accent: "#F97316"
      },
      {
        label: "Groups",
        value: String(props.coachGroups.length),
        detail: "training splits",
        accent: "#38BDF8"
      },
      {
        label: "Assignments",
        value: String(coachOpenAssignments),
        detail: coachCompletedAthletes ? `${coachCompletedAthletes} completions` : "waiting on athletes",
        accent: "#34D399"
      },
      {
        label: "Invites",
        value: String(props.coachPendingInvites.length),
        detail: props.coachPendingInvites.length ? "awaiting response" : "inbox clear",
        accent: "#A78BFA"
      }
    ];
    const coachUrgentItems = [
      props.coachPendingInvites.length
        ? {
            id: "invites",
            label: "Invites",
            title: `${props.coachPendingInvites.length} athlete invite${props.coachPendingInvites.length === 1 ? "" : "s"} waiting`,
            detail: "Open Team Hub to follow up or assign groups before more roster work."
          }
        : null,
      assignmentsNeedingFollowUp.length
        ? {
            id: "assignments",
            label: "Assignments",
            title: `${assignmentsNeedingFollowUp[0].remainingCount} athlete${assignmentsNeedingFollowUp[0].remainingCount === 1 ? "" : "s"} still owe ${assignmentsNeedingFollowUp[0].title}`,
            detail: assignmentsNeedingFollowUp[0].completedAthleteNames.length
              ? `Completed so far: ${assignmentsNeedingFollowUp[0].completedAthleteNames.join(", ")}`
              : "No completions yet."
          }
        : null,
      coachUpcomingEvent
        ? {
            id: "event",
            label: "Next Event",
            title: coachUpcomingEvent.title,
            detail: `${new Date(coachUpcomingEvent.scheduledAt).toLocaleString()} | ${coachUpcomingEvent.distanceKm}k`
          }
        : null
    ].filter((item): item is { id: string; label: string; title: string; detail: string } => Boolean(item));

    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Coach Hub</Text>
          <Text style={styles.title}>
            {props.selectedClub ? props.selectedClub.name : "Choose a team to organize your roster, assignments, and NIL oversight."}
          </Text>
          <Text style={styles.subtitle}>
            {props.selectedClub
              ? `${props.clubMembers.length} athletes | ${props.clubEvents.length} upcoming events`
              : `${props.myClubs.length} teams available`}
          </Text>
        </View>
        {props.sampleModeEnabled ? (
          <SectionCard title="Sample Mode" subtitle="Every surface is preloaded so you can test actions without setup.">
            <View style={styles.stack}>
              <Text style={styles.note}>Includes a team, recruiting programs, NIL activity, chat threads, assignments, and owned social posts.</Text>
              {props.onOpenSampleGuide ? (
                <ActionButton label="Open Guided Demo" onPress={props.onOpenSampleGuide} />
              ) : null}
              {props.onResetSampleWorkspace ? (
                <ActionButton label="Reset Sample Data" onPress={props.onResetSampleWorkspace} tone="secondary" />
              ) : null}
            </View>
          </SectionCard>
        ) : null}
        <ScrollView contentContainerStyle={styles.coachStatPalette} horizontal showsHorizontalScrollIndicator={false}>
          {coachStatPalette.map((stat) => (
            <View key={stat.label} style={styles.compactStatCard}>
              <View style={[styles.compactStatAccent, { backgroundColor: stat.accent }]} />
              <Text style={styles.compactStatLabel}>{stat.label}</Text>
              <Text style={styles.compactStatValue}>{stat.value}</Text>
              <Text style={styles.compactStatDetail}>{stat.detail}</Text>
            </View>
          ))}
        </ScrollView>
        <View style={styles.actionsRow}>
          <ActionButton label="Open Team Hub" onPress={props.onOpenTeamHub} />
          <ActionButton label="Open Assignments" onPress={props.onOpenAssignments} tone="secondary" />
          <ActionButton label="Open Chat" onPress={props.onOpenChat} tone="secondary" />
          {props.onOpenInbox ? <ActionButton label="Open Inbox" onPress={props.onOpenInbox} tone="secondary" /> : null}
          {nilEnabled ? <ActionButton label="Open NIL" onPress={props.onOpenNil} tone="secondary" /> : null}
        </View>
        {showDemoHighlights ? (
          <SectionCard title="Presentation Flow" subtitle="Show these three coach flows first.">
            <View style={styles.stack}>
              <View style={styles.assignmentSnapshotCard}>
                <Text style={styles.assignmentTitle}>1. Team Operations</Text>
                <Text style={styles.note}>Roster, attendance, and athlete detail.</Text>
                <ActionButton label="Show Team Hub" onPress={props.onOpenTeamHub} tone="secondary" />
              </View>
              <View style={styles.assignmentSnapshotCard}>
                <Text style={styles.assignmentTitle}>2. Assignment Review</Text>
                <Text style={styles.note}>Filters, submissions, and bulk review.</Text>
                <ActionButton label="Show Assignments" onPress={props.onOpenAssignments} tone="secondary" />
              </View>
              <View style={styles.assignmentSnapshotCard}>
                <Text style={styles.assignmentTitle}>3. Communication</Text>
                <Text style={styles.note}>Chat threads and social activity feed.</Text>
                <View style={styles.actionsRow}>
                  <ActionButton label="Show Chat" onPress={props.onOpenChat} tone="secondary" />
                  <ActionButton label="Show Social" onPress={props.onOpenSocial} tone="secondary" />
                </View>
              </View>
            </View>
          </SectionCard>
        ) : null}
        <SectionCard title="Today" subtitle="The most important items for the active team.">
          <View style={styles.stack}>
            <View style={styles.focusGrid}>
              <View style={styles.focusCard}>
                <Text style={styles.focusLabel}>Pending Invites</Text>
                <Text style={styles.focusTitle}>{props.coachPendingInvites.length ? `${props.coachPendingInvites.length} waiting` : "Inbox clear"}</Text>
                <Text style={styles.focusMeta}>
                  {props.coachPendingInvites.length
                    ? "Roster additions still need a response."
                    : "No outstanding athlete invitations."}
                </Text>
              </View>
              <View style={styles.focusCard}>
                <Text style={styles.focusLabel}>Assignment Status</Text>
                <Text style={styles.focusTitle}>{assignmentsNeedingFollowUp.length ? assignmentsNeedingFollowUp[0].title : "Nothing overdue"}</Text>
                <Text style={styles.focusMeta}>
                  {assignmentsNeedingFollowUp.length
                    ? `${assignmentsNeedingFollowUp[0].remainingCount} athlete${assignmentsNeedingFollowUp[0].remainingCount === 1 ? "" : "s"} still pending`
                    : "Current assignments are either complete or not active."}
                </Text>
              </View>
              <View style={styles.focusCard}>
                <Text style={styles.focusLabel}>Next Event</Text>
                <Text style={styles.focusTitle}>{coachUpcomingEvent ? coachUpcomingEvent.title : "No event scheduled"}</Text>
                <Text style={styles.focusMeta}>
                  {coachUpcomingEvent
                    ? `${new Date(coachUpcomingEvent.scheduledAt).toLocaleString()} | ${coachUpcomingEvent.distanceKm}k`
                    : "Schedule the next meet or workout from Team Hub."}
                </Text>
              </View>
            </View>
            {coachUrgentItems.length ? (
              <View style={styles.stack}>
                {coachUrgentItems.map((item) => (
                  <View key={item.id} style={styles.assignmentSnapshotCard}>
                    <Text style={styles.compactStatLabel}>{item.label}</Text>
                    <Text style={styles.assignmentTitle}>{item.title}</Text>
                    <Text style={styles.note}>{item.detail}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <StatusPanel title="Nothing urgent" body="Invites, assignments, and the next event are all in a good state." />
            )}
          </View>
        </SectionCard>
        <SectionCard title="Team Dashboard" subtitle="The main organizer surface for your active team.">
          <View style={styles.stack}>
            <Text style={styles.note}>Active assignments: {coachOpenAssignments}</Text>
            <Text style={styles.note}>Athlete completions tracked: {coachCompletedAthletes}</Text>
            <Text style={styles.note}>Upcoming events: {props.clubEvents.length}</Text>
            <Text style={styles.note}>
              {nilEnabled ? "Pending NIL / roster work" : "Pending roster work"}: {props.coachPendingInvites.length}
            </Text>
          </View>
        </SectionCard>
        {props.coachPreviewAssignments.length ? (
          <SectionCard title="Assignment Snapshot" subtitle="Recent coach assignments and completions.">
            <View style={styles.stack}>
              {props.coachPreviewAssignments.slice(0, 3).map((assignment) => (
                <View key={assignment.id} style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                  <Text style={styles.assignmentMeta}>{assignment.recipientCount} athletes assigned</Text>
                  <Text style={styles.note}>
                    Completed: {assignment.completedAthleteNames.length ? assignment.completedAthleteNames.join(", ") : "None yet"}
                  </Text>
                </View>
              ))}
            </View>
          </SectionCard>
        ) : (
          <StatusPanel title="No coach assignments yet" body="Create assignments from the Assignments tab with the plus button." />
        )}
        {recentCoachInvites.length ? (
          <SectionCard title="Recent Invites" subtitle="The latest athlete invitations waiting on a response.">
            <View style={styles.stack}>
              {recentCoachInvites.map((invite) => (
                <View key={invite.id} style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>{invite.athleteName}</Text>
                  <Text style={styles.assignmentMeta}>{invite.contact}</Text>
                  <Text style={styles.note}>
                    {invite.groupLabels.length ? `Groups: ${invite.groupLabels.join(", ")}` : "No groups preassigned"}
                  </Text>
                </View>
              ))}
            </View>
          </SectionCard>
        ) : null}
        <SectionCard title="Coach Inbox" subtitle="One place for roster, assignment, and team updates.">
          <View style={styles.stack}>
            {props.coachInboxEntries.length ? (
              props.coachInboxEntries.slice(0, 4).map((entry) => (
                <View key={entry.id} style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>{entry.title}</Text>
                  <Text style={styles.note}>{entry.detail}</Text>
                </View>
              ))
            ) : (
              <StatusPanel title="Coach inbox is clear" body="No invite, assignment, or team setup item needs attention right now." />
            )}
            {props.onOpenInbox ? <ActionButton label="Open Full Inbox" onPress={props.onOpenInbox} tone="secondary" /> : null}
          </View>
        </SectionCard>
        {props.clubEvents.length ? (
          <SectionCard title="Upcoming Events" subtitle="Quick look at what the team is preparing for.">
            <View style={styles.stack}>
              {props.clubEvents.slice(0, 3).map((event) => (
                <View key={event.id} style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>{event.title}</Text>
                  <Text style={styles.assignmentMeta}>
                    {new Date(event.scheduledAt).toLocaleString()} | {event.distanceKm}k
                  </Text>
                </View>
              ))}
            </View>
          </SectionCard>
        ) : null}
      </ScrollView>
    );
  }

  if (selectedActivity) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ActionButton label="Back to Dashboard" onPress={() => setSelectedActivityId(null)} tone="secondary" />
        <ActivityDetailCard
          title={selectedActivity.title}
          providerLabel={selectedActivity.provider.toUpperCase()}
          startedAtLabel={formatActivityStartedAt(selectedActivity.startedAt)}
          sportType={selectedActivity.sportType}
          summary="Detailed workout view from the training sync feed."
          metrics={[
            {
              label: "Distance",
              value: formatActivityDistance(selectedActivity.distanceMeters),
              detail: "Imported from connected activity data"
            },
            {
              label: "Pace",
              value: formatActivityPace(selectedActivity.averagePaceSecondsPerKm)
            },
            {
              label: "Moving Time",
              value: formatDuration(selectedActivity.movingTimeSeconds)
            },
            {
              label: "Elapsed",
              value: formatDuration(selectedActivity.elapsedTimeSeconds)
            },
            {
              label: "Elevation",
              value: `${selectedActivity.elevationGainMeters} m`
            },
            {
              label: "Avg HR",
              value: selectedActivity.averageHeartRate ? `${selectedActivity.averageHeartRate} bpm` : "N/A"
            },
            {
              label: "Visibility",
              value: formatActivityVisibility(selectedActivity.visibility)
            }
          ]}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Victory Lap</Text>
        <Text style={styles.title}>
          {nilEnabled ? "Training, team communication, recruiting, and NIL in one place." : "Training, team communication, and next-level recruiting in one place."}
        </Text>
        <Text style={styles.subtitle}>{props.activeUser?.displayName ?? props.activeUser?.email ?? "Athlete"}</Text>
      </View>
      {props.isLoading ? loadingOverview : null}
      {props.sampleModeEnabled ? (
        <SectionCard title="Sample Mode" subtitle="This view is preloaded with testable athlete flows.">
          <View style={styles.stack}>
            <Text style={styles.note}>Use it to test social posts, recruiting actions, chat, assignments, admin review, and program pages.</Text>
            {props.onOpenSampleGuide ? <ActionButton label="Open Guided Demo" onPress={props.onOpenSampleGuide} /> : null}
            {props.onResetSampleWorkspace ? (
              <ActionButton label="Reset Sample Data" onPress={props.onResetSampleWorkspace} tone="secondary" />
            ) : null}
          </View>
        </SectionCard>
      ) : null}
      {!props.isLoading ? (
        <>
          <SectionCard
            title="Today"
            subtitle={isReleaseVariant ? undefined : "The next things that matter, without making the dashboard feel like a control panel."}
          >
            <View style={styles.stack}>
              <View style={styles.focusGrid}>
                <View style={styles.focusCard}>
                  <Text style={styles.focusLabel}>{priorityAssignment ? (isDueToday ? "Due Today" : "Next Assignment") : "Assignments"}</Text>
                  <Text style={styles.focusTitle}>{priorityAssignment ? priorityAssignment.title : "Nothing urgent"}</Text>
                  <Text style={styles.focusMeta}>
                    {priorityAssignment
                      ? `Due ${new Date(priorityAssignment.dueAt).toLocaleString()}`
                      : "You are clear on assigned work right now."}
                  </Text>
                </View>
                <View style={styles.focusCard}>
                  <Text style={styles.focusLabel}>{nextEvent ? "Next Event" : "Calendar"}</Text>
                  <Text style={styles.focusTitle}>{nextEvent ? nextEvent.title : "No event scheduled"}</Text>
                  <Text style={styles.focusMeta}>
                    {nextEvent
                      ? `${new Date(nextEvent.scheduledAt).toLocaleString()} | ${nextEvent.distanceKm}k`
                      : "Nothing is scheduled right now."}
                  </Text>
                </View>
              </View>
              {priorityAssignment ? <Text style={styles.note}>{priorityAssignment.description}</Text> : null}
              <View style={styles.actionsRow}>
                <ActionButton label="Open Assignments" onPress={props.onOpenAssignments} />
                <ActionButton label="Open Team Hub" onPress={props.onOpenTeamHub} tone="secondary" />
                <ActionButton label="Open Programs" onPress={props.onOpenRecruiting} tone="secondary" />
                {nilEnabled ? <ActionButton label="Open NIL" onPress={props.onOpenNil} tone="secondary" /> : null}
              </View>
            </View>
          </SectionCard>
        {showDemoHighlights ? (
            <SectionCard title="Presentation Flow" subtitle="Show these three athlete flows first.">
              <View style={styles.stack}>
                <View style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>1. Recruiting Database</Text>
                  <Text style={styles.note}>Browse, save, and compare real program pages.</Text>
                  <ActionButton label="Show Programs" onPress={props.onOpenRecruiting} tone="secondary" />
                </View>
                <View style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>2. Team + Assignments</Text>
                  <Text style={styles.note}>Schedule, teammate detail, and submission flow.</Text>
                  <View style={styles.actionsRow}>
                    <ActionButton label="Show Team Hub" onPress={props.onOpenTeamHub} tone="secondary" />
                    <ActionButton label="Show Assignments" onPress={props.onOpenAssignments} tone="secondary" />
                  </View>
                </View>
                <View style={styles.assignmentSnapshotCard}>
                  <Text style={styles.assignmentTitle}>3. Social + Chat</Text>
                  <Text style={styles.note}>Finish with the feed, Strava cards, and chat.</Text>
                  <View style={styles.actionsRow}>
                    <ActionButton label="Show Social" onPress={props.onOpenSocial} tone="secondary" />
                    <ActionButton label="Show Chat" onPress={props.onOpenChat} tone="secondary" />
                  </View>
                </View>
              </View>
            </SectionCard>
          ) : null}
          <View style={styles.statsGrid}>
            <StatCard label="Assignments" value={String(props.dashboard?.activeAssignments ?? 0)} detail="Coach tasks still open" />
            <StatCard label="Chat" value={String(props.dashboard?.unreadChatCount ?? 0)} detail="Unread conversation updates" />
            <StatCard label="Saved Schools" value={String(props.dashboard?.recruitingBookmarkCount ?? 0)} detail="saved for later" />
            <StatCard
              label="Next Meet"
              value={nextEvent ? `${nextEvent.distanceKm}k` : "--"}
              detail={nextEvent?.title ?? "No event scheduled"}
            />
          </View>
          <SectionCard title="Training Sync" subtitle={isReleaseVariant ? undefined : "Keep imported activity current so the feed, dashboard, and assignments stay aligned."}>
            <View style={styles.actionsRow}>
              <ActionButton label="Connect Strava" onPress={props.onConnectStrava} />
              <ActionButton
                disabled={props.isSyncing}
                label={props.isSyncing ? "Syncing..." : "Sync Training"}
                onPress={props.onSyncStrava}
                tone="secondary"
              />
            </View>
          </SectionCard>
          <VitalsCard vitals={props.dashboard?.vitals} />
          {showOperationalNotes ? (
            <SectionCard title="Vitals" subtitle="Read-only data from connected sources.">
              <Text style={styles.note}>Vitals stay synced from external systems and are not edited in the app.</Text>
            </SectionCard>
          ) : null}
          <SectionCard title="Progress" subtitle={isReleaseVariant ? undefined : "Verification and recruiting progress at a glance."}>
            <View style={styles.stack}>
              <Text style={styles.note}>
                Coach verification: {props.dashboard?.coachVerificationStatus?.replaceAll("_", " ") ?? "not requested"}
              </Text>
              <Text style={styles.note}>Pending PB submissions: {props.dashboard?.pendingPersonalBestCount ?? 0}</Text>
              <Text style={styles.note}>Pending team reviews: {props.dashboard?.pendingTeamReviewCount ?? 0}</Text>
              <Text style={styles.note}>Pending uploads: {props.dashboard?.uploadQueueCount ?? 0}</Text>
            </View>
          </SectionCard>
          {props.dashboard?.recentActivities.length ? (
            <SectionCard title="Recent Training" subtitle="Latest imported sessions from connected providers.">
              <View style={styles.stack}>
                {props.dashboard.recentActivities.slice(0, 2).map((activity) => (
                  <ActivityCard
                    key={`${activity.provider}-${activity.providerActivityId}`}
                    activity={activity}
                    onOpen={() => setSelectedActivityId(activity.id)}
                  />
                ))}
                {props.dashboard.recentActivities.length > 2 ? (
                  <Text style={styles.note}>
                    {props.dashboard.recentActivities.length - 2} more activit{props.dashboard.recentActivities.length - 2 === 1 ? "y" : "ies"} are available after sync.
                  </Text>
                ) : null}
              </View>
            </SectionCard>
          ) : (
            <StatusPanel title="No imported training" body="Connect Strava and run a sync to load recent workouts." />
          )}
        </>
      ) : null}
      {showOperationalNotes && props.statusMessage.trim() ? <StatusPanel title="Status" body={props.statusMessage} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, padding: 20 },
  hero: { gap: 10, paddingTop: 24 },
  eyebrow: { color: "#FDBA74", fontSize: 13, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  title: { color: "#F8FAFC", fontSize: 30, fontWeight: "800", lineHeight: 36 },
  subtitle: { color: "#CBD5E1", fontSize: 15, lineHeight: 22 },
  statsGrid: { gap: 12 },
  actionsRow: { gap: 12 },
  stack: { gap: 10 },
  focusGrid: { gap: 12 },
  focusCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
    padding: 16
  },
  focusLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase"
  },
  focusTitle: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 26
  },
  focusMeta: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19
  },
  coachStatPalette: {
    gap: 12,
    paddingRight: 20
  },
  compactStatCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
    minHeight: 116,
    padding: 16,
    width: 142
  },
  compactStatAccent: {
    borderRadius: 999,
    height: 4,
    width: 28
  },
  compactStatLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase"
  },
  compactStatValue: {
    color: "#F8FAFC",
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 32
  },
  compactStatDetail: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  note: { color: "#CBD5E1", fontSize: 14, lineHeight: 20 },
  assignmentTitle: { color: "#F8FAFC", fontSize: 22, fontWeight: "800", lineHeight: 28 },
  assignmentMeta: { color: "#7DD3FC", fontSize: 12, fontWeight: "700", lineHeight: 18 },
  assignmentSnapshotCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    padding: 14
  }
});
