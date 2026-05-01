import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useRef } from "react";
import { Animated, Linking, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
function formatDueAt(value) {
    return new Date(value).toLocaleString();
}
function formatDistance(distanceMeters) {
    return `${(distanceMeters / 1609.34).toFixed(2)} mi`;
}
function formatDuration(totalSeconds) {
    const minutes = Math.round(totalSeconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return hours > 0 ? `${hours}h ${remainingMinutes}m` : `${minutes} min`;
}
function formatPace(secondsPerKm) {
    const secondsPerMile = secondsPerKm * 1.60934;
    const minutes = Math.floor(secondsPerMile / 60);
    const seconds = Math.round(secondsPerMile % 60)
        .toString()
        .padStart(2, "0");
    return `${minutes}:${seconds}/mi`;
}
function formatActivityMeta(activity) {
    return [formatDistance(activity.distanceMeters), formatDuration(activity.movingTimeSeconds), formatPace(activity.averagePaceSecondsPerKm)].join(" • ");
}
function formatDraftMeta(upload) {
    if (!upload) {
        return null;
    }
    const pieces = [upload.mimeType, upload.sizeBytes ? `${Math.round(upload.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
    return pieces.length ? pieces.join(" • ") : null;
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
    return [...groupLabels, ...memberNames].join(", ") || "No recipients selected";
}
function SwipeToRemoveRow({ children, onRemove }) {
    const translateX = useRef(new Animated.Value(0)).current;
    const opened = useRef(false);
    const panResponder = useMemo(() => PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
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
    }), [translateX]);
    return (_jsxs(View, { style: styles.swipeShell, children: [_jsx(Pressable, { accessibilityRole: "button", onPress: onRemove, style: styles.removeAction, children: _jsx(Text, { style: styles.removeActionText, children: "Remove" }) }), _jsx(Animated.View, { ...panResponder.panHandlers, style: [styles.swipeCard, { transform: [{ translateX }] }], children: children })] }));
}
function TrainingActivityRow({ activity }) {
    return (_jsxs(View, { style: styles.activityCard, children: [_jsx(Text, { style: styles.activityTitle, children: activity.title }), _jsx(Text, { style: styles.activityMeta, children: formatActivityMeta(activity) }), _jsx(Text, { style: styles.activityTime, children: new Date(activity.startedAt).toLocaleTimeString() })] }));
}
function CoachComposer(props) {
    return (_jsx(SectionCard, { title: "Create Assignment", subtitle: "Build the assignment, then use the same select-all, group, and athlete targeting flow.", children: _jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.helperText, children: formatCoachSelectionSummary(props.coachAssignmentTargetSelection, props.coachGroups, props.coachRosterMembers) }), _jsx(TextInput, { value: props.coachAssignmentTitle, onChangeText: props.onChangeCoachAssignmentTitle, placeholder: "Assignment title", placeholderTextColor: "#64748B", style: styles.input }), _jsx(TextInput, { value: props.coachAssignmentDescription, onChangeText: props.onChangeCoachAssignmentDescription, placeholder: "Assignment details", placeholderTextColor: "#64748B", multiline: true, style: [styles.input, styles.notesInput] }), _jsx(TextInput, { value: props.coachAssignmentDueAt, onChangeText: props.onChangeCoachAssignmentDueAt, placeholder: "Due at (ISO or local date/time)", placeholderTextColor: "#64748B", style: styles.input }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: `Type: ${props.coachAssignmentType.replaceAll("_", " ")}`, onPress: props.onCycleCoachAssignmentType, tone: "secondary" }), _jsx(ActionButton, { label: `Kind: ${props.coachAssignmentKind === "training" ? "Training" : "Upload"}`, onPress: props.onCycleCoachAssignmentKind, tone: "secondary" })] }), props.coachAssignmentKind === "upload" ? (_jsx(TextInput, { value: props.coachAssignmentExternalUrl, onChangeText: props.onChangeCoachAssignmentExternalUrl, placeholder: "Optional coach link", placeholderTextColor: "#64748B", style: styles.input })) : null, _jsx(ActionButton, { label: "Select Recipients", onPress: props.onOpenCoachAssignmentTargets }), _jsxs(View, { style: styles.targetCard, children: [_jsx(Pressable, { accessibilityRole: "button", onPress: props.onToggleCoachAssignmentAll, style: [
                                styles.selectionChip,
                                props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipActive : null
                            ], children: _jsx(Text, { style: [
                                    styles.selectionChipText,
                                    props.coachAssignmentTargetSelection.selectedAll ? styles.selectionChipTextActive : null
                                ], children: "Select All Team Members" }) }), _jsxs(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentExpandedSection("groups"), style: styles.expandHeader, children: [_jsx(Text, { style: styles.sectionLabel, children: "Groups" }), _jsx(Text, { style: styles.expandLabel, children: props.coachAssignmentExpandedSections.groups ? "Hide" : "Show" })] }), props.coachAssignmentExpandedSections.groups ? (_jsx(View, { style: styles.recipientWrap, children: props.coachGroups.map((group) => {
                                const isSelected = props.coachAssignmentTargetSelection.selectedGroupIds.includes(group.id);
                                return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentGroup(group.id), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: group.label }) }, group.id));
                            }) })) : null, _jsxs(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentExpandedSection("members"), style: styles.expandHeader, children: [_jsx(Text, { style: styles.sectionLabel, children: "Athletes" }), _jsx(Text, { style: styles.expandLabel, children: props.coachAssignmentExpandedSections.members ? "Hide" : "Show" })] }), props.coachAssignmentExpandedSections.members ? (_jsx(View, { style: styles.recipientWrap, children: props.coachRosterMembers.map((member) => {
                                const isSelected = props.coachAssignmentTargetSelection.selectedMemberIds.includes(member.userId);
                                return (_jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onToggleCoachAssignmentMember(member.userId), style: [styles.selectionChip, isSelected ? styles.selectionChipActive : null], children: _jsx(Text, { style: [styles.selectionChipText, isSelected ? styles.selectionChipTextActive : null], children: member.displayName }) }, member.userId));
                            }) })) : null, _jsx(ActionButton, { label: "Create Coach Assignment", onPress: props.onCreateCoachAssignment })] })] }) }));
}
export function AssignmentsScreen(props) {
    const runtimeConfig = useMobileRuntimeConfig();
    const isReleaseVariant = runtimeConfig.isReleasePresentation;
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Assignments" }), props.coachModeEnabled ? (_jsx(SectionCard, { title: "Current Assignments", subtitle: "Track what is active and who has already completed each assignment.", children: _jsx(View, { style: styles.stack, children: props.coachPreviewAssignments.length ? (props.coachPreviewAssignments.map((assignment) => (_jsxs(View, { style: styles.previewAssignmentCard, children: [_jsx(Text, { style: styles.activityTitle, children: assignment.title }), _jsxs(Text, { style: styles.assignmentMeta, children: [assignment.kind === "training" ? "Training" : "Upload", " \u2022 ", assignment.type.replaceAll("_", " ")] }), _jsx(Text, { style: styles.helperText, children: assignment.targetLabels.join(", ") }), _jsxs(Text, { style: styles.helperText, children: [assignment.recipientCount, " athletes \u2022 Due ", formatDueAt(assignment.dueAt)] }), _jsxs(View, { style: styles.completionCard, children: [_jsx(Text, { style: styles.sectionLabel, children: "Completed" }), assignment.completedAthleteNames.length ? (_jsx(View, { style: styles.recipientWrap, children: assignment.completedAthleteNames.map((athleteName) => (_jsx(View, { style: styles.completionChip, children: _jsx(Text, { style: styles.completionChipText, children: athleteName }) }, `${assignment.id}-${athleteName}`))) })) : (_jsx(Text, { style: styles.emptyState, children: "No completions yet." }))] }), _jsx(Text, { style: styles.body, children: assignment.description }), assignment.externalUrl ? _jsx(Text, { style: styles.link, children: assignment.externalUrl }) : null] }, assignment.id)))) : (_jsx(StatusPanel, { title: "No coach assignments yet", body: "Use the plus button to create the first assignment." })) }) })) : null, props.coachModeEnabled && props.isCoachComposerOpen ? _jsx(CoachComposer, { ...props }) : null, !props.coachModeEnabled && props.assignments.length ? (props.assignments.map((assignment) => {
                const uploadDraft = props.assignmentUploadDrafts[assignment.id];
                const uploadDraftMeta = formatDraftMeta(uploadDraft);
                const noteValue = props.assignmentNotes[assignment.id] ?? assignment.notes ?? "";
                const isSubmitting = props.submittingAssignmentId === assignment.id;
                return (_jsx(SectionCard, { title: assignment.title, subtitle: `Due ${formatDueAt(assignment.dueAt)} • ${assignment.type.replaceAll("_", " ")} • ${assignment.coachName}`, children: _jsxs(View, { style: styles.stack, children: [_jsxs(View, { style: styles.badgeRow, children: [_jsx(Text, { style: [styles.badge, styles.kindBadge], children: assignment.kind === "training" ? "Training" : "Upload" }), _jsx(Text, { style: [styles.badge, styles.statusBadge], children: assignment.status.replace("_", " ") })] }), _jsx(Text, { style: styles.body, children: assignment.description }), assignment.externalUrl ? (_jsx(Pressable, { accessibilityRole: "link", onPress: () => void Linking.openURL(assignment.externalUrl), children: _jsx(Text, { style: styles.link, children: "Open coach link" }) })) : null, assignment.kind === "training" ? (_jsxs(View, { style: styles.stack, children: [!isReleaseVariant ? (_jsx(StatusPanel, { title: "Training", body: "Matching Strava runs can be added here, and linked runs can be removed with a swipe." })) : null, _jsx(Text, { style: styles.sectionLabel, children: "Submitted Activities" }), assignment.linkedActivities.length ? (_jsx(View, { style: styles.stack, children: assignment.linkedActivities.map((activity) => (_jsx(SwipeToRemoveRow, { onRemove: () => {
                                                props.onRemoveActivity(assignment.id, activity.id);
                                            }, children: _jsx(TrainingActivityRow, { activity: activity }) }, activity.id))) })) : (_jsx(Text, { style: styles.emptyState, children: "No activities linked yet for this assignment day." })), _jsx(Text, { style: styles.sectionLabel, children: "Available Activities" }), assignment.availableActivities.length ? (_jsx(View, { style: styles.stack, children: assignment.availableActivities.map((activity) => (_jsxs(View, { style: styles.availableActivityCard, children: [_jsxs(View, { style: styles.availableActivityCopy, children: [_jsx(Text, { style: styles.activityTitle, children: activity.title }), _jsx(Text, { style: styles.activityMeta, children: formatActivityMeta(activity) })] }), _jsx(Pressable, { accessibilityRole: "button", onPress: () => props.onAddActivity(assignment.id, activity.id), style: styles.addActivityButton, children: _jsx(Text, { style: styles.addActivityButtonText, children: "+" }) })] }, activity.id))) })) : (_jsx(Text, { style: styles.emptyState, children: "No additional runs from that day are available to add." }))] })) : (_jsxs(View, { style: styles.stack, children: [!isReleaseVariant ? _jsx(StatusPanel, { title: "Upload", body: "Add a file, photo, or video for this assignment." }) : null, assignment.uploads.length ? (_jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.sectionLabel, children: "Submitted Uploads" }), assignment.uploads.map((upload) => (_jsxs(View, { style: styles.uploadCard, children: [_jsx(Text, { style: styles.uploadName, children: upload.fileName }), _jsxs(Text, { style: styles.uploadMeta, children: [upload.kind, " \u2022 ", upload.status] })] }, upload.id)))] })) : null, _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: "Add Photo / Video", onPress: () => props.onPickMedia(assignment.id), tone: "secondary" }), _jsx(ActionButton, { label: "Add File", onPress: () => props.onPickDocument(assignment.id), tone: "secondary" })] }), uploadDraft ? (_jsxs(View, { style: styles.selectedUploadCard, children: [_jsx(Text, { style: styles.uploadName, children: uploadDraft.name }), uploadDraftMeta ? _jsx(Text, { style: styles.uploadMeta, children: uploadDraftMeta }) : null, _jsx(ActionButton, { label: "Clear Selected Upload", onPress: () => props.onClearUpload(assignment.id), tone: "secondary" })] })) : (_jsx(Text, { style: styles.emptyState, children: "No new upload selected yet." }))] })), _jsx(TextInput, { onChangeText: (value) => props.onChangeNotes(assignment.id, value), placeholder: assignment.kind === "training"
                                    ? "Optional note about splits, effort, or changes"
                                    : "Optional note about what you uploaded", placeholderTextColor: "#64748B", style: [styles.input, styles.notesInput], value: noteValue }), _jsx(ActionButton, { disabled: isSubmitting, label: isSubmitting
                                    ? "Saving..."
                                    : assignment.kind === "training"
                                        ? "Save Training Submission"
                                        : "Submit Upload", onPress: () => props.onSubmit(assignment.id), tone: assignment.status === "submitted" || assignment.status === "reviewed" ? "secondary" : "primary" })] }) }, assignment.id));
            })) : !props.coachModeEnabled ? (_jsx(StatusPanel, { title: "No assignments yet", body: "Join a team to unlock assignments." })) : null, !props.assignments.length && props.coachModeEnabled && !props.coachPreviewAssignments.length ? (_jsx(ActionButton, { label: "Open Team Hub", onPress: props.onBrowseTeams, tone: "secondary" })) : null] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 12 },
    inlineActions: { gap: 10 },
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
