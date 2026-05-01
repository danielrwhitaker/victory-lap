import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ClubCard } from "../clubs/club-card";
import { CreateClubCard } from "../clubs/create-club-card";
import { CreateEventCard } from "../clubs/create-event-card";
import { DiscoveryFilterCard } from "../clubs/discovery-filter-card";
import { EventCard } from "../clubs/event-card";
import { MemberListCard } from "../clubs/member-list-card";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
function formatCoachDisciplineRole(role) {
    return role === "all"
        ? "All Roles"
        : role.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function formatCoachGroupFilter(groupId, groups) {
    if (groupId === "all") {
        return "All Groups";
    }
    return groups.find((group) => group.id === groupId)?.label ?? "All Groups";
}
function formatClubMeta(club) {
    return `${club.city} • ${club.memberCount ?? 0} athletes`;
}
function formatCoachSelectionSummary(selection, groups, members) {
    if (selection.selectedAll) {
        return "Entire Team";
    }
    const groupLabels = selection.selectedGroupIds
        .map((groupId) => groups.find((group) => group.id === groupId)?.label)
        .filter((label) => Boolean(label));
    const memberNames = selection.selectedMemberIds
        .map((memberId) => members.find((member) => member.userId === memberId)?.displayName)
        .filter((label) => Boolean(label));
    const labels = [...groupLabels, ...memberNames];
    return labels.length ? labels.join(", ") : "No recipients selected";
}
export function TeamScreen(props) {
    const [selectedCoachAthleteId, setSelectedCoachAthleteId] = useState(null);
    const recommendedClub = props.clubs.find((club) => !props.myClubs.some((myClub) => myClub.id === club.id));
    const selectedCoachAthlete = useMemo(() => props.coachRosterMembers.find((member) => member.userId === selectedCoachAthleteId) ?? null, [props.coachRosterMembers, selectedCoachAthleteId]);
    if (props.coachModeEnabled) {
        if (!props.selectedClub) {
            return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Coach Teams" }), _jsx(StatusPanel, { title: "Coach Mode", body: "Pick the team you want to manage. Once inside, Team Hub stays focused on that single roster." }), props.myClubs.length ? (props.myClubs.map((club) => (_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                            props.onSelectClub(club);
                        }, style: styles.teamPickerCard, children: [_jsxs(View, { style: styles.teamPickerCopy, children: [_jsx(Text, { style: styles.teamPickerName, children: club.name }), _jsx(Text, { style: styles.teamPickerMeta, children: formatClubMeta(club) }), _jsx(Text, { style: styles.teamPickerBody, children: club.description })] }), _jsx(Text, { style: styles.teamPickerAction, children: "Open" })] }, club.id)))) : (_jsx(StatusPanel, { title: "No coach teams yet", body: "Join or create a team before using coach mode." }))] }));
        }
        const actionPanel = props.coachActionMode === "actions" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsx(ActionButton, { label: "Create Group", onPress: () => props.onSelectCoachActionMode("group") }), _jsx(ActionButton, { label: "Schedule Event", onPress: () => props.onSelectCoachActionMode("event"), tone: "secondary" }), _jsx(ActionButton, { label: "Invite Athlete", onPress: () => props.onSelectCoachActionMode("invite"), tone: "secondary" }), _jsx(ActionButton, { label: "Assign Workout", onPress: () => props.onSelectCoachActionMode("assignment"), tone: "secondary" })] })) : props.coachActionMode === "group" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsx(Text, { style: styles.actionSheetTitle, children: "Create Group" }), _jsx(TextInput, { value: props.coachGroupDraftName, onChangeText: props.onChangeCoachGroupDraftName, placeholder: "New group or subgroup", placeholderTextColor: "#64748B", style: styles.input }), _jsxs(View, { style: styles.actions, children: [_jsx(ActionButton, { label: `Parent: ${props.coachGroupDraftParentId
                                ? props.coachGroups.find((group) => group.id === props.coachGroupDraftParentId)?.label ?? "Top Level"
                                : "Top Level"}`, onPress: props.onCycleCoachGroupDraftParent, tone: "secondary" }), _jsx(ActionButton, { label: "Save Group", onPress: props.onCreateCoachGroup })] })] })) : props.coachActionMode === "invite" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsx(Text, { style: styles.actionSheetTitle, children: "Invite Athlete" }), _jsx(TextInput, { value: props.coachInviteName, onChangeText: props.onChangeCoachInviteName, placeholder: "Athlete name", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.coachInviteContact, onChangeText: props.onChangeCoachInviteContact, placeholder: "Email or phone", placeholderTextColor: "#64748B", style: styles.input }), _jsxs(View, { style: styles.selectorCard, children: [_jsx(Text, { style: styles.selectorTitle, children: "Add to Groups" }), _jsx(View, { style: styles.selectorWrap, children: props.coachGroups.length ? (props.coachGroups.map((group) => {
                                const isSelected = props.coachInviteGroupIds.includes(group.id);
                                return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachInviteGroup(group.id), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: group.label }) }, group.id));
                            })) : (_jsx(Text, { style: styles.emptyState, children: "No groups created yet." })) })] }), _jsx(ActionButton, { label: "Send Invite", onPress: props.onCreateCoachInvite })] })) : props.coachActionMode === "event" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsx(Text, { style: styles.actionSheetTitle, children: "Schedule Event" }), _jsx(CreateEventCard, { disabled: props.isEventSaving, distanceKm: props.eventDistanceKm, onChangeDistanceKm: props.onChangeEventDistanceKm, onChangeScheduledAt: props.onChangeEventScheduledAt, onChangeTitle: props.onChangeEventTitle, onSubmit: props.onCreateEvent, scheduledAt: props.eventScheduledAt, title: props.eventTitle })] })) : props.coachActionMode === "assignment" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsx(Text, { style: styles.actionSheetTitle, children: "Assign Workout" }), _jsx(TextInput, { value: props.coachAssignmentTitle, onChangeText: props.onChangeCoachAssignmentTitle, placeholder: "Assignment title", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.coachAssignmentDescription, onChangeText: props.onChangeCoachAssignmentDescription, placeholder: "Assignment details", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.multilineInput] }), _jsx(TextInput, { value: props.coachAssignmentDueAt, onChangeText: props.onChangeCoachAssignmentDueAt, placeholder: "Due at", placeholderTextColor: "#64748B", style: styles.input }), _jsxs(View, { style: styles.actions, children: [_jsx(ActionButton, { label: `Type: ${props.coachAssignmentType.replaceAll("_", " ")}`, onPress: props.onCycleCoachAssignmentType, tone: "secondary" }), _jsx(ActionButton, { label: `Kind: ${props.coachAssignmentKind === "training" ? "Training" : "Upload"}`, onPress: props.onCycleCoachAssignmentKind, tone: "secondary" })] }), props.coachAssignmentKind === "upload" ? (_jsx(TextInput, { value: props.coachAssignmentExternalUrl, onChangeText: props.onChangeCoachAssignmentExternalUrl, placeholder: "Optional coach link", placeholderTextColor: "#64748B", style: styles.input })) : null, _jsx(ActionButton, { label: "Select Recipients", onPress: props.onOpenCoachAssignmentTargets })] })) : props.coachActionMode === "assignmentTargets" ? (_jsxs(View, { style: styles.coachActionSheet, children: [_jsxs(View, { style: styles.confirmationHeader, children: [_jsx(Text, { style: styles.actionSheetTitle, children: "Confirm Assignment" }), _jsx(Pressable, { accessibilityRole: "button", onPress: props.onCreateCoachAssignment, style: styles.confirmButton, children: _jsx(Ionicons, { color: "#FFF7ED", name: "checkmark", size: 18 }) })] }), _jsx(Text, { style: styles.coachSectionBody, children: formatCoachSelectionSummary(props.coachAssignmentTargetSelection, props.coachGroups, props.coachRosterMembers) }), _jsx(View, { style: styles.selectorCard, children: _jsx(Pressable, { accessibilityRole: "button", onPress: props.onToggleCoachAssignmentAll, style: [
                            styles.selectionChip,
                            props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipActive : null
                        ], children: _jsx(Text, { style: [
                                styles.selectionChipText,
                                props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipTextActive : null
                            ], children: "Select All Team Members" }) }) }), _jsxs(View, { style: styles.selectorCard, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentExpandedSection("groups"), style: styles.expandHeader, children: [_jsx(Text, { style: styles.selectorTitle, children: "Groups" }), _jsx(Text, { style: styles.expandLabel, children: props.coachAssignmentExpandedSections.groups ? "Hide" : "Show" })] }), props.coachAssignmentExpandedSections.groups ? (_jsx(View, { style: styles.selectorWrap, children: props.coachGroups.map((group) => {
                                const isSelected = props.coachAssignmentTargetSelection.selectedGroupIds.includes(group.id);
                                return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentGroup(group.id), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: group.label }) }, group.id));
                            }) })) : null] }), _jsxs(View, { style: styles.selectorCard, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentExpandedSection("members"), style: styles.expandHeader, children: [_jsx(Text, { style: styles.selectorTitle, children: "Athletes" }), _jsx(Text, { style: styles.expandLabel, children: props.coachAssignmentExpandedSections.members ? "Hide" : "Show" })] }), props.coachAssignmentExpandedSections.members ? (_jsx(View, { style: styles.selectorWrap, children: props.coachRosterMembers.map((member) => {
                                const isSelected = props.coachAssignmentTargetSelection.selectedMemberIds.includes(member.userId);
                                return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentMember(member.userId), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: member.displayName }) }, member.userId));
                            }) })) : null] })] })) : null;
        if (selectedCoachAthlete) {
            return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(View, { style: styles.detailHeader, children: _jsx(ActionButton, { label: "Back to Roster", onPress: () => {
                                setSelectedCoachAthleteId(null);
                            }, tone: "secondary" }) }), _jsxs(View, { style: styles.athleteHeroCard, children: [_jsx(Text, { style: styles.athleteHeroName, children: selectedCoachAthlete.displayName }), _jsxs(Text, { style: styles.athleteHeroMeta, children: [selectedCoachAthlete.weeklyMileageMiles, " mi this week"] }), _jsx(Text, { style: styles.athleteHeroMeta, children: selectedCoachAthlete.homeCity }), _jsxs(Text, { style: styles.athleteHeroMeta, children: [formatCoachDisciplineRole(selectedCoachAthlete.discipline), selectedCoachAthlete.groupLabels.length ? ` • ${selectedCoachAthlete.groupLabels.join(", ")}` : " • No groups"] })] }), _jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Group Placement" }), _jsx(Text, { style: styles.coachSectionBody, children: "Add this athlete to as many groups as you need, or tap again to remove them from one." }), _jsx(View, { style: styles.selectorWrap, children: props.coachGroups.map((group) => {
                                    const isSelected = selectedCoachAthlete.groupIds.includes(group.id);
                                    return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleMemberGroup(selectedCoachAthlete.userId, group.id), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: group.label }) }, group.id));
                                }) })] }), _jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Next-Level Profile" }), _jsx(Text, { style: styles.coachSectionBody, children: "This page is meant to become the focused recruiting and coaching profile for the athlete you are managing." }), _jsxs(Text, { style: styles.inlineMetaText, children: ["Discipline focus: ", formatCoachDisciplineRole(selectedCoachAthlete.discipline)] }), _jsxs(Text, { style: styles.inlineMetaText, children: ["Membership: ", selectedCoachAthlete.membershipRole] })] })] }));
        }
        return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(View, { style: styles.detailHeader, children: props.myClubs.length > 1 ? (_jsx(ActionButton, { label: "Back to Teams", onPress: props.onBackToCoachTeams, tone: "secondary" })) : null }), actionPanel, _jsx(StatusPanel, { title: "Coach Hub", body: "Compact roster first. Open any athlete for a focused profile page, and use the top-right plus menu for groups, events, and assignments." }), _jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Roster Filters" }), _jsxs(View, { style: styles.actions, children: [_jsx(ActionButton, { label: `Role: ${formatCoachDisciplineRole(props.coachRoleFilter)}`, onPress: props.onCycleCoachRoleFilter, tone: "secondary" }), _jsx(ActionButton, { label: `Group: ${formatCoachGroupFilter(props.coachGroupFilter, props.coachGroups)}`, onPress: props.onCycleCoachGroupFilter, tone: "secondary" }), _jsx(ActionButton, { label: "Reset", onPress: props.onResetCoachFilters, tone: "secondary" })] })] }), _jsxs(View, { style: styles.coachRosterCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Athletes" }), _jsxs(Text, { style: styles.coachSectionBody, children: [props.filteredCoachRosterMembers.length, " of ", props.coachRosterMembers.length, " athletes shown."] }), props.filteredCoachRosterMembers.length ? (props.filteredCoachRosterMembers.map((member) => (_jsxs(View, { style: styles.rosterCard, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                        setSelectedCoachAthleteId(member.userId);
                                    }, style: styles.rosterRowMain, children: [_jsx(Text, { style: styles.rosterRowName, children: member.displayName }), _jsxs(Text, { style: styles.rosterRowMeta, children: [member.weeklyMileageMiles, " mi this week"] }), _jsxs(Text, { style: styles.rosterRowMeta, children: [formatCoachDisciplineRole(member.discipline), member.groupLabels.length ? ` • ${member.groupLabels.join(", ")}` : ""] })] }), _jsx(View, { style: styles.selectorWrap, children: props.coachGroups.map((group) => {
                                        const isSelected = member.groupIds.includes(group.id);
                                        return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleMemberGroup(member.userId, group.id), style: [styles.miniSelectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.miniSelectionChipText, isSelected ? styles.selectionChipTextActive : null], children: group.name }) }, group.id));
                                    }) })] }, member.userId)))) : (_jsx(Text, { style: styles.emptyState, children: "No athletes match the active coach filters." }))] }), props.clubEvents.length ? (_jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Upcoming Events" }), props.clubEvents.map((event) => (_jsxs(View, { style: styles.stack, children: [_jsx(EventCard, { attendees: props.eventAttendees[event.id] ?? [], attending: props.myRsvpEventIds.includes(event.id), event: event, onToggleRsvp: () => props.onToggleRsvp(event.id) }), props.isSelectedClubOwner ? (_jsx(ActionButton, { label: "Delete Meet", onPress: () => props.onDeleteEvent(event.id), tone: "secondary" })) : null] }, event.id)))] })) : null, _jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Team Management" }), _jsx(MemberListCard, { activeUserId: props.activeUserId, members: props.clubMembers, onRemoveMember: props.onRemoveMember, onTransferOwnership: props.onTransferOwnership, ownerUserId: props.selectedClub.ownerId })] }), props.coachPendingInvites.length ? (_jsxs(View, { style: styles.coachCard, children: [_jsx(Text, { style: styles.coachSectionTitle, children: "Pending Invites" }), props.coachPendingInvites.map((invite) => (_jsxs(View, { style: styles.inviteCard, children: [_jsx(Text, { style: styles.rosterRowName, children: invite.athleteName }), _jsx(Text, { style: styles.rosterRowMeta, children: invite.contact }), _jsx(Text, { style: styles.rosterRowMeta, children: invite.groupLabels.length ? `Groups: ${invite.groupLabels.join(", ")}` : "Team default" })] }, invite.id)))] })) : null] }));
    }
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Team Hub" }), !props.myClubs.length && recommendedClub ? (_jsx(StatusPanel, { title: "Quick Start", body: `Join ${recommendedClub.name} to unlock coach assignments, team chat, and seeded demo activity for testing.` })) : null, _jsx(CreateClubCard, { city: props.clubCity, description: props.clubDescription, disabled: props.isClubSaving, name: props.clubName, onChangeCity: props.onChangeClubCity, onChangeDescription: props.onChangeClubDescription, onChangeName: props.onChangeClubName, onSubmit: props.onSaveClub }), props.selectedClubId ? (_jsx(View, { style: styles.actions, children: props.isSelectedClubOwner ? (_jsxs(_Fragment, { children: [_jsx(ActionButton, { label: "Update Selected Team", onPress: props.onSaveClub, tone: "secondary" }), _jsx(ActionButton, { label: "Delete Team", onPress: props.onLeaveOrDeleteClub, tone: "secondary" })] })) : (_jsx(ActionButton, { label: "Leave Team", onPress: props.onLeaveOrDeleteClub, tone: "secondary" })) })) : null, props.myClubs.length ? (props.myClubs.map((club) => (_jsxs(View, { style: styles.stack, children: [_jsx(ClubCard, { club: club }), _jsx(ActionButton, { label: props.selectedClubId === club.id ? "Selected Team" : "Select Team", onPress: () => props.onSelectClub(club), tone: "secondary" })] }, `mine-${club.id}`)))) : (_jsx(StatusPanel, { title: "No teams yet", body: "Join a squad or create one to start coordinating workouts." })), props.selectedClubId ? (_jsxs(_Fragment, { children: [_jsx(MemberListCard, { activeUserId: props.activeUserId, members: props.clubMembers, onRemoveMember: props.onRemoveMember, onTransferOwnership: props.onTransferOwnership, ownerUserId: props.selectedClub?.ownerId ?? null }), _jsx(CreateEventCard, { disabled: props.isEventSaving, distanceKm: props.eventDistanceKm, onChangeDistanceKm: props.onChangeEventDistanceKm, onChangeScheduledAt: props.onChangeEventScheduledAt, onChangeTitle: props.onChangeEventTitle, onSubmit: props.onCreateEvent, scheduledAt: props.eventScheduledAt, title: props.eventTitle }), props.clubEvents.length ? (props.clubEvents.map((event) => (_jsxs(View, { style: styles.stack, children: [_jsx(EventCard, { attendees: props.eventAttendees[event.id] ?? [], attending: props.myRsvpEventIds.includes(event.id), event: event, onToggleRsvp: () => props.onToggleRsvp(event.id) }), props.isSelectedClubOwner ? (_jsx(ActionButton, { label: "Delete Meet", onPress: () => props.onDeleteEvent(event.id), tone: "secondary" })) : null] }, event.id)))) : (_jsx(StatusPanel, { title: "No meets scheduled", body: "Create a meet or team event for the selected squad." }))] })) : null, _jsx(DiscoveryFilterCard, { city: props.discoveryCity, onApply: props.onApplyDiscovery, onChangeCity: props.onChangeDiscoveryCity, onChangeSearch: props.onChangeDiscoverySearch, onChangeSkillBand: props.onChangeDiscoverySkillBand, onChangeSort: props.onChangeDiscoverySort, onChangeWeeklyMileage: props.onChangeDiscoveryWeeklyMileage, onReset: props.onResetDiscovery, search: props.discoverySearch, skillBand: props.discoverySkillBand, sort: props.discoverySort, weeklyMileage: props.discoveryWeeklyMileage }), props.clubs.length ? (props.clubs.map((club) => (_jsxs(View, { style: styles.stack, children: [_jsx(ClubCard, { club: club }), props.myClubs.some((myClub) => myClub.id === club.id) ? (_jsx(ActionButton, { label: props.selectedClubId === club.id ? "Selected Team" : "Select Team", onPress: () => props.onSelectClub(club), tone: "secondary" })) : (_jsx(ActionButton, { label: "Join Team", onPress: () => props.onJoinClub(club.id), tone: "secondary" }))] }, club.id)))) : (_jsx(StatusPanel, { title: "No teams found", body: "Seed the database or adjust the filters to discover squads." }))] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 10 },
    actions: { gap: 10 },
    detailHeader: { gap: 10 },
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
