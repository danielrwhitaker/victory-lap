import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
function formatConversationSubtitle(conversation) {
    const participantNames = conversation.participants.map((participant) => participant.displayName).join(", ");
    return `${conversation.type === "recruiting" ? "Recruiting" : "Team"} chat | ${participantNames}`;
}
function formatAttachmentMeta(draft) {
    if (!draft) {
        return null;
    }
    const pieces = [draft.mimeType, draft.sizeBytes ? `${Math.round(draft.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
    return pieces.length ? pieces.join(" • ") : null;
}
function getOnlineParticipantNames(conversation, activeUserId) {
    if (!conversation) {
        return [];
    }
    return conversation.participants
        .filter((participant) => participant.userId !== activeUserId && participant.onlineStatusVisible && participant.isOnline)
        .map((participant) => participant.displayName);
}
function getReadReceiptLabel(message, conversation, activeUserId) {
    if (!conversation || message.senderId !== activeUserId) {
        return null;
    }
    const seenBy = conversation.participants.filter((participant) => {
        if (participant.userId === activeUserId || !participant.lastReadAt) {
            return false;
        }
        return new Date(participant.lastReadAt).getTime() >= new Date(message.createdAt).getTime();
    });
    if (!seenBy.length) {
        return null;
    }
    return `Seen by ${seenBy.map((participant) => participant.displayName).join(", ")}`;
}
export function ChatScreen(props) {
    const runtimeConfig = useMobileRuntimeConfig();
    const currentClub = props.myClubs.find((club) => club.id === props.newConversationClubId) ?? null;
    const onlineParticipantNames = getOnlineParticipantNames(props.selectedConversation, props.activeUserId);
    const attachmentMeta = formatAttachmentMeta(props.chatAttachmentDraft);
    const isReleaseVariant = runtimeConfig.isReleasePresentation;
    if (props.selectedConversationId && props.selectedConversation) {
        return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsxs(View, { style: styles.threadHeader, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: props.onBackToList, style: styles.backButton, children: [_jsx(Ionicons, { color: "#F8FAFC", name: "arrow-back", size: 18 }), _jsx(Text, { style: styles.backButtonText, children: "Conversations" })] }), _jsxs(View, { style: styles.threadHeaderCopy, children: [_jsx(Text, { style: styles.title, children: props.selectedConversation.title }), _jsx(Text, { style: styles.threadSubtitle, children: formatConversationSubtitle(props.selectedConversation) })] })] }), props.selectedConversation.nilApplicationId && !isReleaseVariant ? (_jsx(StatusPanel, { title: "NIL Conversation", body: "Linked to an active NIL application." })) : null, onlineParticipantNames.length ? (isReleaseVariant ? (_jsxs(Text, { style: styles.threadMeta, children: ["Online: ", onlineParticipantNames.join(", ")] })) : (_jsx(StatusPanel, { title: "Online now", body: onlineParticipantNames.join(", ") }))) : null, _jsx(SectionCard, { title: "", subtitle: undefined, children: _jsxs(View, { style: styles.stack, children: [props.messages.length ? (props.messages.map((message) => {
                                const isMine = props.activeUserId === message.senderId;
                                const readReceiptLabel = getReadReceiptLabel(message, props.selectedConversation, props.activeUserId);
                                return (_jsxs(View, { style: [styles.messageBubble, isMine ? styles.messageMine : styles.messageTheirs], children: [_jsx(Text, { style: styles.messageSender, children: message.senderName }), _jsx(Text, { style: styles.messageBody, children: message.body }), message.attachments.length ? (_jsx(View, { style: styles.messageAttachments, children: message.attachments.map((attachment) => (_jsxs(View, { style: styles.attachmentChip, children: [_jsx(Ionicons, { color: "#FDBA74", name: "attach", size: 14 }), _jsx(Text, { style: styles.attachmentChipText, children: attachment.fileName })] }, attachment.id))) })) : null, message.deliveryStatus ? (_jsx(Text, { style: styles.deliveryState, children: message.deliveryStatus === "sending" ? "Sending..." : "Failed to send" })) : null, readReceiptLabel ? _jsx(Text, { style: styles.readReceipt, children: readReceiptLabel }) : null, !isMine ? (_jsx(ActionButton, { label: props.reportingMessageId === message.id ? "Reporting..." : "Report Message", onPress: () => {
                                                props.onReportMessage(message.id);
                                            }, disabled: props.reportingMessageId === message.id, tone: "secondary" })) : null] }, message.id));
                            })) : (_jsx(Text, { style: styles.emptyState, children: "No messages yet." })), props.typingParticipantNames.length ? (_jsxs(Text, { style: styles.typingState, children: [props.typingParticipantNames.join(", "), " ", props.typingParticipantNames.length === 1 ? "is" : "are", " typing..."] })) : null] }) }), _jsx(SectionCard, { title: "", subtitle: undefined, children: _jsxs(View, { style: styles.stack, children: [!isReleaseVariant ? (_jsx(TextInput, { onChangeText: props.onChangeReportDetails, placeholder: "Optional report note", placeholderTextColor: "#64748B", style: styles.input, value: props.reportDetails })) : null, props.chatAttachmentDraft ? (_jsxs(View, { style: styles.selectedAttachmentCard, children: [_jsx(Text, { style: styles.selectedAttachmentName, children: props.chatAttachmentDraft.name }), attachmentMeta ? _jsx(Text, { style: styles.selectedAttachmentMeta, children: attachmentMeta }) : null, _jsx(ActionButton, { label: "Clear Attachment", onPress: props.onClearAttachment, tone: "secondary" })] })) : null, props.isAttachmentOptionsOpen ? (_jsxs(View, { style: styles.attachmentOptions, children: [_jsx(ActionButton, { label: "Photo / Video", onPress: props.onPickAttachmentMedia, tone: "secondary" }), _jsx(ActionButton, { label: "File", onPress: props.onPickAttachmentDocument, tone: "secondary" })] })) : null, _jsxs(View, { style: styles.composerRow, children: [_jsx(Pressable, { accessibilityRole: "button", onPress: props.onToggleAttachmentOptions, style: styles.plusButton, children: _jsx(Ionicons, { color: "#F8FAFC", name: props.isAttachmentOptionsOpen ? "close" : "add", size: 18 }) }), _jsx(TextInput, { onChangeText: props.onChangeChatDraft, placeholder: "Message coaches, athletes, or recruits", placeholderTextColor: "#64748B", style: [styles.input, styles.composerInput], value: props.chatDraft }), _jsx(Pressable, { accessibilityRole: "button", disabled: props.isSending || (!props.chatDraft.trim() && !props.chatAttachmentDraft), onPress: props.onSendMessage, style: ({ pressed }) => [
                                            styles.sendButton,
                                            (props.isSending || (!props.chatDraft.trim() && !props.chatAttachmentDraft)) ? styles.sendButtonDisabled : null,
                                            pressed ? styles.pressed : null
                                        ], children: _jsx(Ionicons, { color: "#FFF7ED", name: "paper-plane", size: 16 }) })] })] }) })] }));
    }
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Chat" }), _jsx(SectionCard, { title: "", subtitle: undefined, children: _jsx(View, { style: styles.stack, children: props.conversations.length ? (props.conversations.map((conversation) => (_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                            props.onSelectConversation(conversation.id);
                        }, style: ({ pressed }) => [styles.conversationCard, pressed ? styles.pressed : null], children: [_jsxs(Text, { style: styles.conversationTitle, children: [conversation.title, conversation.unreadCount > 0 ? `  •  ${conversation.unreadCount} new` : ""] }), _jsx(Text, { style: styles.conversationMeta, children: formatConversationSubtitle(conversation) }), conversation.latestMessage ? (_jsxs(Text, { style: styles.conversationPreview, children: [conversation.latestMessage.senderName, ": ", conversation.latestMessage.body] })) : (_jsx(Text, { style: styles.conversationPreview, children: "No messages yet." }))] }, conversation.id)))) : (_jsx(StatusPanel, { title: "No conversations yet", body: "Start a new chat from the top-right button." })) }) }), props.isComposerOpen ? (_jsx(SectionCard, { title: "Start Conversation", subtitle: isReleaseVariant ? undefined : "Search the directory and pick participants.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { onChangeText: props.onChangeNewConversationTitle, placeholder: "Optional conversation title", placeholderTextColor: "#64748B", style: styles.input, value: props.newConversationTitle }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: `Type: ${props.newConversationType === "team" ? "Team" : "Recruiting"}`, onPress: () => {
                                        props.onChangeNewConversationType(props.newConversationType === "team" ? "recruiting" : "team");
                                    }, tone: "secondary" }), props.myClubs.length ? (_jsx(ActionButton, { label: currentClub ? `Club: ${currentClub.name}` : "Attach Club", onPress: () => {
                                        const currentIndex = props.myClubs.findIndex((club) => club.id === props.newConversationClubId);
                                        const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % (props.myClubs.length + 1) : 0;
                                        props.onChangeNewConversationClubId(nextIndex === props.myClubs.length ? null : props.myClubs[nextIndex]?.id ?? null);
                                    }, tone: "secondary" })) : null] }), _jsx(TextInput, { onChangeText: props.onChangeDirectorySearch, placeholder: "Search athletes or coaches", placeholderTextColor: "#64748B", style: styles.input, value: props.directorySearch }), _jsx(ActionButton, { disabled: props.isDirectorySearching, label: props.isDirectorySearching ? "Searching..." : "Refresh Directory", onPress: props.onSearchDirectory, tone: "secondary" }), _jsx(View, { style: styles.stack, children: props.directoryUsers.length ? (props.directoryUsers.map((user) => {
                                const isSelected = props.selectedChatParticipantIds.includes(user.id);
                                return (_jsxs(Pressable, { accessibilityRole: "button", onPress: () => {
                                        props.onToggleParticipant(user.id);
                                    }, style: ({ pressed }) => [
                                        styles.directoryCard,
                                        isSelected ? styles.directoryCardActive : null,
                                        pressed ? styles.pressed : null
                                    ], children: [_jsxs(View, { style: styles.directoryCopy, children: [_jsx(Text, { style: styles.directoryName, children: user.displayName }), _jsxs(Text, { style: styles.directoryMeta, children: [user.homeCity, " | ", user.experienceLevel] })] }), _jsx(Text, { style: styles.directoryAction, children: isSelected ? "Selected" : "Tap to add" })] }, user.id));
                            })) : (_jsxs(View, { style: styles.stack, children: [_jsx(Text, { style: styles.emptyState, children: "No directory results loaded yet. Refresh to load athletes and coaches." }), !props.myClubs.length ? (_jsx(ActionButton, { label: "Open Team Hub", onPress: props.onBrowseTeams, tone: "secondary" })) : null] })) }), _jsxs(View, { style: styles.inlineActions, children: [_jsx(ActionButton, { label: "Close", onPress: props.onCloseComposer, tone: "secondary" }), _jsx(ActionButton, { disabled: props.isConversationCreating || !props.selectedChatParticipantIds.length, label: props.isConversationCreating ? "Creating..." : "Create Conversation", onPress: props.onCreateConversation })] })] }) })) : null] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    threadSubtitle: { color: "#94A3B8", fontSize: 12, fontWeight: "600", lineHeight: 18 },
    threadMeta: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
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
    threadHeader: {
        gap: 10
    },
    threadHeaderCopy: {
        gap: 4
    },
    backButton: {
        alignItems: "center",
        alignSelf: "flex-start",
        flexDirection: "row",
        gap: 6
    },
    backButtonText: {
        color: "#F8FAFC",
        fontSize: 13,
        fontWeight: "700"
    },
    conversationCard: {
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        padding: 14
    },
    conversationTitle: {
        color: "#F8FAFC",
        fontSize: 15,
        fontWeight: "800"
    },
    conversationMeta: {
        color: "#7DD3FC",
        fontSize: 12,
        lineHeight: 18
    },
    conversationPreview: {
        color: "#CBD5E1",
        fontSize: 13,
        lineHeight: 19
    },
    messageBubble: {
        borderRadius: 16,
        gap: 6,
        maxWidth: "92%",
        padding: 12
    },
    messageMine: {
        alignSelf: "flex-end",
        backgroundColor: "#9A3412"
    },
    messageTheirs: {
        alignSelf: "flex-start",
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderWidth: 1
    },
    messageSender: {
        color: "#FDE68A",
        fontSize: 12,
        fontWeight: "700"
    },
    messageBody: {
        color: "#F8FAFC",
        fontSize: 14,
        lineHeight: 20
    },
    messageAttachments: {
        gap: 6
    },
    attachmentChip: {
        alignItems: "center",
        alignSelf: "flex-start",
        backgroundColor: "rgba(15, 23, 42, 0.6)",
        borderColor: "#475569",
        borderRadius: 999,
        borderWidth: 1,
        flexDirection: "row",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    attachmentChipText: {
        color: "#F8FAFC",
        fontSize: 12,
        fontWeight: "600"
    },
    deliveryState: {
        color: "#FDE68A",
        fontSize: 11,
        fontWeight: "700"
    },
    typingState: {
        color: "#7DD3FC",
        fontSize: 13,
        fontStyle: "italic",
        lineHeight: 18
    },
    readReceipt: {
        color: "#FDBA74",
        fontSize: 11,
        fontWeight: "700"
    },
    composerRow: {
        alignItems: "center",
        flexDirection: "row",
        gap: 10
    },
    plusButton: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderColor: "#334155",
        borderRadius: 16,
        borderWidth: 1,
        height: 48,
        justifyContent: "center",
        width: 48
    },
    composerInput: {
        flex: 1
    },
    sendButton: {
        alignItems: "center",
        backgroundColor: "#F97316",
        borderRadius: 16,
        height: 48,
        justifyContent: "center",
        width: 48
    },
    sendButtonDisabled: {
        opacity: 0.45
    },
    attachmentOptions: {
        gap: 10
    },
    selectedAttachmentCard: {
        backgroundColor: "#0F172A",
        borderColor: "#F97316",
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        padding: 14
    },
    selectedAttachmentName: {
        color: "#F8FAFC",
        fontSize: 14,
        fontWeight: "700"
    },
    selectedAttachmentMeta: {
        color: "#94A3B8",
        fontSize: 12,
        lineHeight: 18
    },
    directoryCard: {
        alignItems: "center",
        backgroundColor: "#0F172A",
        borderColor: "#243041",
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: "row",
        gap: 10,
        justifyContent: "space-between",
        padding: 14
    },
    directoryCardActive: {
        borderColor: "#F97316"
    },
    directoryCopy: {
        flex: 1,
        gap: 4
    },
    directoryName: {
        color: "#F8FAFC",
        fontSize: 15,
        fontWeight: "800"
    },
    directoryMeta: {
        color: "#7DD3FC",
        fontSize: 12,
        lineHeight: 18
    },
    directoryAction: {
        color: "#FDBA74",
        fontSize: 12,
        fontWeight: "700"
    },
    emptyState: {
        color: "#94A3B8",
        fontSize: 14,
        lineHeight: 20
    },
    pressed: {
        opacity: 0.86
    }
});
