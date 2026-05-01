import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useMobileRuntimeConfig } from "../../config";
import { ActivityCard } from "../activities/activity-card";
import { ActionButton } from "../home/action-button";
import { StatCard } from "../home/stat-card";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
import { VitalsCard } from "./vitals-card";
export function DashboardScreen(props) {
    const runtimeConfig = useMobileRuntimeConfig();
    const isReleaseVariant = runtimeConfig.isReleasePresentation;
    const nilEnabled = props.nilEnabled ?? runtimeConfig.isNilEnabled;
    const showOperationalNotes = !isReleaseVariant;
    const coachOpenAssignments = props.coachPreviewAssignments.length;
    const coachCompletedAthletes = props.coachPreviewAssignments.reduce((count, assignment) => count + assignment.completedAthleteNames.length, 0);
    const priorityAssignment = [...props.assignments]
        .filter((assignment) => assignment.status === "assigned")
        .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())[0];
    const isDueToday = priorityAssignment
        ? new Date(priorityAssignment.dueAt).toDateString() === new Date().toDateString()
        : false;
    if (props.coachModeEnabled) {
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
                detail: props.coachPendingInvites.length ? "needs follow-up" : "inbox clear",
                accent: "#A78BFA"
            }
        ];
        return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsxs(View, { style: styles.hero, children: [_jsx(Text, { style: styles.eyebrow, children: "Coach Hub" }), _jsx(Text, { style: styles.title, children: props.selectedClub ? props.selectedClub.name : "Choose a team to organize your roster, assignments, and NIL oversight." }), _jsx(Text, { style: styles.subtitle, children: props.selectedClub
                                ? `${props.clubMembers.length} athletes | ${props.clubEvents.length} upcoming events`
                                : `${props.myClubs.length} teams available` })] }), props.sampleModeEnabled ? (_jsx(SectionCard, { title: "Sample Workspace", subtitle: "Every surface is preloaded so you can test actions without setup.", children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.note, children: "Includes a team, recruiting programs, NIL activity, chat threads, assignments, and owned social posts." }), props.onOpenSampleGuide ? (_jsx(ActionButton, { label: "Open Guided Demo", onPress: props.onOpenSampleGuide })) : null, props.onResetSampleWorkspace ? (_jsx(ActionButton, { label: "Reset Sample Data", onPress: props.onResetSampleWorkspace, tone: "secondary" })) : null] }) })) : null, _jsx(ScrollView, { contentContainerStyle: styles.coachStatPalette, horizontal: true, showsHorizontalScrollIndicator: false, children: coachStatPalette.map((stat) => (_jsxs(View, { style: styles.compactStatCard, children: [_jsx(View, { style: [styles.compactStatAccent, { backgroundColor: stat.accent }] }), _jsx(Text, { style: styles.compactStatLabel, children: stat.label }), _jsx(Text, { style: styles.compactStatValue, children: stat.value }), _jsx(Text, { style: styles.compactStatDetail, children: stat.detail })] }, stat.label))) }), _jsxs(View, { style: styles.actionsRow, children: [_jsx(ActionButton, { label: "Open Team Hub", onPress: props.onOpenTeamHub }), _jsx(ActionButton, { label: "Open Assignments", onPress: props.onOpenAssignments, tone: "secondary" }), nilEnabled ? _jsx(ActionButton, { label: "Open NIL", onPress: props.onOpenNil, tone: "secondary" }) : null] }), _jsx(SectionCard, { title: "Team Dashboard", subtitle: "The main organizer surface for your active team.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(Text, { style: styles.note, children: ["Active assignments: ", coachOpenAssignments] }), _jsxs(Text, { style: styles.note, children: ["Athlete completions tracked: ", coachCompletedAthletes] }), _jsxs(Text, { style: styles.note, children: ["Upcoming events: ", props.clubEvents.length] }), _jsxs(Text, { style: styles.note, children: [nilEnabled ? "Pending NIL / roster follow-up" : "Pending roster follow-up", ": ", props.coachPendingInvites.length] })] }) }), props.coachPreviewAssignments.length ? (_jsx(SectionCard, { title: "Assignment Snapshot", subtitle: "Recent coach assignments and completions.", children: _jsx(View, { style: styles.stack, children: props.coachPreviewAssignments.slice(0, 3).map((assignment) => (_jsxs(View, { style: styles.assignmentSnapshotCard, children: [_jsx(Text, { style: styles.assignmentTitle, children: assignment.title }), _jsxs(Text, { style: styles.assignmentMeta, children: [assignment.recipientCount, " athletes assigned"] }), _jsxs(Text, { style: styles.note, children: ["Completed: ", assignment.completedAthleteNames.length ? assignment.completedAthleteNames.join(", ") : "None yet"] })] }, assignment.id))) }) })) : (_jsx(StatusPanel, { title: "No coach assignments yet", body: "Create assignments from the Assignments tab with the plus button." })), props.clubEvents.length ? (_jsx(SectionCard, { title: "Upcoming Events", subtitle: "Quick look at what the team is preparing for.", children: _jsx(View, { style: styles.stack, children: props.clubEvents.slice(0, 3).map((event) => (_jsxs(View, { style: styles.assignmentSnapshotCard, children: [_jsx(Text, { style: styles.assignmentTitle, children: event.title }), _jsxs(Text, { style: styles.assignmentMeta, children: [new Date(event.scheduledAt).toLocaleString(), " | ", event.distanceKm, "k"] })] }, event.id))) }) })) : null] }));
    }
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsxs(View, { style: styles.hero, children: [_jsx(Text, { style: styles.eyebrow, children: "Victory Lap" }), _jsx(Text, { style: styles.title, children: nilEnabled ? "Training, team communication, recruiting, and NIL in one place." : "Training, team communication, and next-level recruiting in one place." }), _jsx(Text, { style: styles.subtitle, children: props.activeUser?.displayName ?? props.activeUser?.email ?? "Athlete" })] }), props.sampleModeEnabled ? (_jsx(SectionCard, { title: "Sample Workspace", subtitle: "This shell is preloaded with testable athlete flows.", children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.note, children: "Use it to test social delete, recruiting actions, chat, assignments, admin queues, and program pages." }), props.onOpenSampleGuide ? _jsx(ActionButton, { label: "Open Guided Demo", onPress: props.onOpenSampleGuide }) : null, props.onResetSampleWorkspace ? (_jsx(ActionButton, { label: "Reset Sample Data", onPress: props.onResetSampleWorkspace, tone: "secondary" })) : null] }) })) : null, priorityAssignment ? (_jsx(SectionCard, { title: isDueToday ? "Today's Assignment" : "Next Assignment", subtitle: `Due ${new Date(priorityAssignment.dueAt).toLocaleString()}`, children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.assignmentTitle, children: priorityAssignment.title }), _jsx(Text, { style: styles.note, children: priorityAssignment.description }), _jsxs(Text, { style: styles.assignmentMeta, children: ["Coach: ", priorityAssignment.coachName] }), _jsx(ActionButton, { label: "Open Assignments", onPress: props.onOpenAssignments })] }) })) : null, _jsxs(View, { style: styles.statsGrid, children: [_jsx(StatCard, { label: "Assignments", value: String(props.dashboard?.activeAssignments ?? 0), detail: "Coach tasks still open" }), _jsx(StatCard, { label: "Chat", value: String(props.dashboard?.unreadChatCount ?? 0), detail: "Unread conversation updates" }), _jsx(StatCard, { label: "Saved Schools", value: String(props.dashboard?.recruitingBookmarkCount ?? 0), detail: "Recruiting shortlist" }), _jsx(StatCard, { label: "Next Meet", value: props.dashboard?.nextEvent ? `${props.dashboard.nextEvent.distanceKm}k` : "--", detail: props.dashboard?.nextEvent?.title ?? "No event scheduled" })] }), _jsxs(View, { style: styles.actionsRow, children: [_jsx(ActionButton, { label: "Connect Strava", onPress: props.onConnectStrava }), _jsx(ActionButton, { disabled: props.isSyncing, label: props.isSyncing ? "Syncing..." : "Sync Training", onPress: props.onSyncStrava, tone: "secondary" })] }), _jsx(VitalsCard, { vitals: props.dashboard?.vitals }), showOperationalNotes ? (_jsx(SectionCard, { title: "Vitals", subtitle: "Read-only data from connected sources.", children: _jsx(Text, { style: styles.note, children: "Vitals stay synced from external systems and are not edited in the app." }) })) : null, _jsx(SectionCard, { title: "Progress", subtitle: isReleaseVariant ? undefined : "Verification and recruiting progress at a glance.", children: _jsxs(View, { style: styles.stack, children: [_jsxs(Text, { style: styles.note, children: ["Coach verification: ", props.dashboard?.coachVerificationStatus?.replaceAll("_", " ") ?? "not requested"] }), _jsxs(Text, { style: styles.note, children: ["Pending PB submissions: ", props.dashboard?.pendingPersonalBestCount ?? 0] }), _jsxs(Text, { style: styles.note, children: ["Pending team reviews: ", props.dashboard?.pendingTeamReviewCount ?? 0] }), _jsxs(Text, { style: styles.note, children: ["Upload queue: ", props.dashboard?.uploadQueueCount ?? 0] })] }) }), props.dashboard?.recentActivities.length ? (_jsx(SectionCard, { title: "Recent Training", subtitle: "Latest imported sessions from connected providers.", children: _jsx(View, { style: styles.stack, children: props.dashboard.recentActivities.map((activity) => (_jsx(ActivityCard, { activity: activity }, `${activity.provider}-${activity.providerActivityId}`))) }) })) : (_jsx(StatusPanel, { title: "No imported training", body: "Connect Strava and run a sync to load recent workouts." })), showOperationalNotes && props.statusMessage.trim() ? _jsx(StatusPanel, { title: "Status", body: props.statusMessage }) : null] }));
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
