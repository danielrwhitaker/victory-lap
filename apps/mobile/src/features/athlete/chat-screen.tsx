import React, { useDeferredValue, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ChatConversationSummary, ChatMessage, Club, UserDirectoryEntry } from "@victorylap/domain";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";

type ChatMessageView = ChatMessage & {
  deliveryStatus?: "sending" | "failed";
};

type AttachmentDraft = {
  name: string;
  mimeType?: string;
  sizeBytes?: number;
};

type InboxFilter = "all" | "unread" | "team" | "recruiting";

type ChatScreenProps = {
  activeUserId: string | null;
  myClubs: Club[];
  newConversationTitle: string;
  newConversationType: "team" | "recruiting";
  newConversationClubId: string | null;
  onChangeNewConversationTitle: (value: string) => void;
  onChangeNewConversationType: (value: "team" | "recruiting") => void;
  onChangeNewConversationClubId: (value: string | null) => void;
  directorySearch: string;
  onChangeDirectorySearch: (value: string) => void;
  onSearchDirectory: () => void;
  directoryUsers: UserDirectoryEntry[];
  selectedChatParticipantIds: string[];
  onToggleParticipant: (userId: string) => void;
  isDirectorySearching: boolean;
  isConversationCreating: boolean;
  onCreateConversation: () => void;
  conversations: ChatConversationSummary[];
  selectedConversationId: string | null;
  selectedConversation: ChatConversationSummary | null;
  messages: ChatMessageView[];
  chatDraft: string;
  isSending: boolean;
  typingParticipantNames: string[];
  reportDetails: string;
  reportingMessageId: string | null;
  isComposerOpen: boolean;
  isAttachmentOptionsOpen: boolean;
  chatAttachmentDraft?: AttachmentDraft;
  onCloseComposer: () => void;
  onBackToList: () => void;
  onSelectConversation: (conversationId: string) => void;
  onChangeChatDraft: (value: string) => void;
  onSendMessage: () => void;
  onToggleAttachmentOptions: () => void;
  onPickAttachmentMedia: () => void;
  onPickAttachmentDocument: () => void;
  onClearAttachment: () => void;
  onChangeReportDetails: (value: string) => void;
  onReportMessage: (messageId: string) => void;
  onBrowseTeams: () => void;
};

function formatConversationSubtitle(conversation: ChatConversationSummary): string {
  const participantNames = conversation.participants.map((participant) => participant.displayName).join(", ");
  return `${conversation.type === "recruiting" ? "Recruiting" : "Team"} chat | ${participantNames}`;
}

function formatConversationTimestamp(value?: string): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatAttachmentMeta(draft?: AttachmentDraft): string | null {
  if (!draft) {
    return null;
  }

  const pieces = [draft.mimeType, draft.sizeBytes ? `${Math.round(draft.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
  return pieces.length ? pieces.join(" | ") : null;
}

function getOnlineParticipantNames(
  conversation: ChatConversationSummary | null,
  activeUserId: string | null
): string[] {
  if (!conversation) {
    return [];
  }

  return conversation.participants
    .filter(
      (participant) =>
        participant.userId !== activeUserId && participant.onlineStatusVisible && participant.isOnline
    )
    .map((participant) => participant.displayName);
}

function getReadReceiptLabel(
  message: ChatMessageView,
  conversation: ChatConversationSummary | null,
  activeUserId: string | null
): string | null {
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

export function ChatScreen(props: ChatScreenProps): React.JSX.Element {
  const runtimeConfig = useMobileRuntimeConfig();
  const currentClub = props.myClubs.find((club) => club.id === props.newConversationClubId) ?? null;
  const onlineParticipantNames = getOnlineParticipantNames(props.selectedConversation, props.activeUserId);
  const attachmentMeta = formatAttachmentMeta(props.chatAttachmentDraft);
  const isReleaseVariant = runtimeConfig.isReleasePresentation;
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>("all");
  const [conversationSearch, setConversationSearch] = useState("");
  const deferredConversations = useDeferredValue(props.conversations);
  const deferredMessages = useDeferredValue(props.messages);
  const inboxSummary = useMemo(
    () => ({
      unread: props.conversations.reduce((total, conversation) => total + conversation.unreadCount, 0),
      team: props.conversations.filter((conversation) => conversation.type === "team").length,
      recruiting: props.conversations.filter((conversation) => conversation.type === "recruiting").length
    }),
    [props.conversations]
  );

  const visibleConversations = useMemo(() => {
    const normalizedSearch = conversationSearch.trim().toLowerCase();

    return deferredConversations.filter((conversation) => {
      if (inboxFilter === "unread" && conversation.unreadCount === 0) {
        return false;
      }
      if (inboxFilter === "team" && conversation.type !== "team") {
        return false;
      }
      if (inboxFilter === "recruiting" && conversation.type !== "recruiting") {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }

      const haystack = [
        conversation.title,
        conversation.latestMessage?.body,
        ...conversation.participants.map((participant) => participant.displayName)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedSearch);
    });
  }, [conversationSearch, deferredConversations, inboxFilter]);

  if (props.selectedConversationId && props.selectedConversation) {
    const threadHeader = (
      <View style={styles.stack}>
        <View style={styles.threadHeader}>
          <Pressable accessibilityRole="button" onPress={props.onBackToList} style={styles.backButton}>
            <Ionicons color="#F8FAFC" name="arrow-back" size={18} />
            <Text style={styles.backButtonText}>Conversations</Text>
          </Pressable>
          <View style={styles.threadHeaderCopy}>
            <Text style={styles.title}>{props.selectedConversation.title}</Text>
            <Text style={styles.threadSubtitle}>{formatConversationSubtitle(props.selectedConversation)}</Text>
          </View>
        </View>
        {props.selectedConversation.nilApplicationId && !isReleaseVariant ? (
          <StatusPanel title="NIL Conversation" body="Linked to an active NIL application." />
        ) : null}
        {onlineParticipantNames.length ? (
          isReleaseVariant ? (
            <Text style={styles.threadMeta}>Online: {onlineParticipantNames.join(", ")}</Text>
          ) : (
            <StatusPanel title="Online now" body={onlineParticipantNames.join(", ")} />
          )
        ) : null}
      </View>
    );

    const threadFooter = (
      <View style={styles.stack}>
        {props.typingParticipantNames.length ? (
          <Text style={styles.typingState}>
            {props.typingParticipantNames.join(", ")} {props.typingParticipantNames.length === 1 ? "is" : "are"} typing...
          </Text>
        ) : null}
        <SectionCard title="" subtitle={undefined}>
          <View style={styles.stack}>
            {!isReleaseVariant ? (
              <TextInput
                onChangeText={props.onChangeReportDetails}
                placeholder="Optional report note"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.reportDetails}
              />
            ) : null}
            {props.chatAttachmentDraft ? (
              <View style={styles.selectedAttachmentCard}>
                <Text style={styles.selectedAttachmentName}>{props.chatAttachmentDraft.name}</Text>
                {attachmentMeta ? <Text style={styles.selectedAttachmentMeta}>{attachmentMeta}</Text> : null}
                <ActionButton label="Clear Attachment" onPress={props.onClearAttachment} tone="secondary" />
              </View>
            ) : null}
            {props.isAttachmentOptionsOpen ? (
              <View style={styles.attachmentOptions}>
                <ActionButton label="Photo / Video" onPress={props.onPickAttachmentMedia} tone="secondary" />
                <ActionButton label="File" onPress={props.onPickAttachmentDocument} tone="secondary" />
              </View>
            ) : null}
            <View style={styles.composerRow}>
              <Pressable accessibilityRole="button" onPress={props.onToggleAttachmentOptions} style={styles.plusButton}>
                <Ionicons color="#F8FAFC" name={props.isAttachmentOptionsOpen ? "close" : "add"} size={18} />
              </Pressable>
              <TextInput
                onChangeText={props.onChangeChatDraft}
                placeholder="Message coaches, athletes, or recruits"
                placeholderTextColor="#64748B"
                style={[styles.input, styles.composerInput]}
                value={props.chatDraft}
              />
              <Pressable
                accessibilityRole="button"
                disabled={props.isSending || (!props.chatDraft.trim() && !props.chatAttachmentDraft)}
                onPress={props.onSendMessage}
                style={({ pressed }) => [
                  styles.sendButton,
                  (props.isSending || (!props.chatDraft.trim() && !props.chatAttachmentDraft)) ? styles.sendButtonDisabled : null,
                  pressed ? styles.pressed : null
                ]}
              >
                <Ionicons color="#FFF7ED" name="paper-plane" size={16} />
              </Pressable>
            </View>
          </View>
        </SectionCard>
      </View>
    );

    return (
      <FlatList
        data={deferredMessages}
        keyExtractor={(message) => message.id}
        renderItem={({ item: message }) => {
          const isMine = props.activeUserId === message.senderId;
          const readReceiptLabel = getReadReceiptLabel(
            message,
            props.selectedConversation,
            props.activeUserId
          );

          return (
            <View style={[styles.messageBubble, isMine ? styles.messageMine : styles.messageTheirs]}>
              <Text style={styles.messageSender}>{message.senderName}</Text>
              <Text style={styles.messageBody}>{message.body}</Text>
              {message.attachments.length ? (
                <View style={styles.messageAttachments}>
                  {message.attachments.map((attachment) => (
                    <View key={attachment.id} style={styles.attachmentChip}>
                      <Ionicons color="#FDBA74" name="attach" size={14} />
                      <Text style={styles.attachmentChipText}>{attachment.fileName}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {message.deliveryStatus ? (
                <Text style={styles.deliveryState}>
                  {message.deliveryStatus === "sending" ? "Sending..." : "Failed to send"}
                </Text>
              ) : null}
              {readReceiptLabel ? <Text style={styles.readReceipt}>{readReceiptLabel}</Text> : null}
              {!isMine ? (
                <ActionButton
                  label={props.reportingMessageId === message.id ? "Reporting..." : "Report Message"}
                  onPress={() => {
                    props.onReportMessage(message.id);
                  }}
                  disabled={props.reportingMessageId === message.id}
                  tone="secondary"
                />
              ) : null}
            </View>
          );
        }}
        ListHeaderComponent={threadHeader}
        ListEmptyComponent={
          <SectionCard title="" subtitle={undefined}>
            <Text style={styles.emptyState}>No messages yet.</Text>
          </SectionCard>
        }
        ListFooterComponent={threadFooter}
        ItemSeparatorComponent={() => <View style={styles.listSpacer} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews
        windowSize={8}
        initialNumToRender={10}
        showsVerticalScrollIndicator={false}
      />
    );
  }

  const inboxHeader = (
    <View style={styles.stack}>
      <Text style={styles.title}>Chat</Text>
      <Text style={styles.threadMeta}>Team and recruiting conversations in one inbox.</Text>
      <View style={styles.filterRow}>
        {([
          { id: "all", label: "All" },
          { id: "unread", label: "Unread" },
          { id: "team", label: "Team" },
          { id: "recruiting", label: "Recruiting" }
        ] as const).map((option) => (
          <Text
            key={option.id}
            onPress={() => setInboxFilter(option.id)}
            style={[styles.filterChip, inboxFilter === option.id ? styles.filterChipActive : null]}
          >
            {option.label}
          </Text>
        ))}
      </View>
      <TextInput
        onChangeText={setConversationSearch}
        placeholder="Search conversations"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={conversationSearch}
      />
      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Unread</Text>
          <Text style={styles.summaryValue}>{inboxSummary.unread}</Text>
          <Text style={styles.summaryMeta}>messages waiting</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Team</Text>
          <Text style={styles.summaryValue}>{inboxSummary.team}</Text>
          <Text style={styles.summaryMeta}>team threads</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Recruiting</Text>
          <Text style={styles.summaryValue}>{inboxSummary.recruiting}</Text>
          <Text style={styles.summaryMeta}>recruiting threads</Text>
        </View>
      </View>
      <Text style={styles.threadMeta}>
        Showing {visibleConversations.length} of {props.conversations.length}.
      </Text>
    </View>
  );

  const inboxFooter = props.isComposerOpen ? (
    <SectionCard
      title="Start Conversation"
      subtitle={isReleaseVariant ? undefined : "Search the directory and choose participants."}
    >
      <View style={styles.stack}>
        <TextInput
          onChangeText={props.onChangeNewConversationTitle}
          placeholder="Optional conversation title"
          placeholderTextColor="#64748B"
          style={styles.input}
          value={props.newConversationTitle}
        />
        <View style={styles.inlineActions}>
          <ActionButton
            label={`Type: ${props.newConversationType === "team" ? "Team" : "Recruiting"}`}
            onPress={() => {
              props.onChangeNewConversationType(props.newConversationType === "team" ? "recruiting" : "team");
            }}
            tone="secondary"
          />
          {props.myClubs.length ? (
            <ActionButton
              label={currentClub ? `Club: ${currentClub.name}` : "Attach Club"}
              onPress={() => {
                const currentIndex = props.myClubs.findIndex((club) => club.id === props.newConversationClubId);
                const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % (props.myClubs.length + 1) : 0;
                props.onChangeNewConversationClubId(
                  nextIndex === props.myClubs.length ? null : props.myClubs[nextIndex]?.id ?? null
                );
              }}
              tone="secondary"
            />
          ) : null}
        </View>
        <TextInput
          onChangeText={props.onChangeDirectorySearch}
          placeholder="Search athletes or coaches"
          placeholderTextColor="#64748B"
          style={styles.input}
          value={props.directorySearch}
        />
        <ActionButton
          disabled={props.isDirectorySearching}
          label={props.isDirectorySearching ? "Searching..." : "Refresh Directory"}
          onPress={props.onSearchDirectory}
          tone="secondary"
        />
        {props.selectedChatParticipantIds.length ? (
          <View style={styles.selectionSummaryCard}>
            <Text style={styles.selectionSummaryTitle}>
              {props.selectedChatParticipantIds.length} participant{props.selectedChatParticipantIds.length === 1 ? "" : "s"} selected
            </Text>
            <Text style={styles.selectionSummaryBody}>
              Pick a title if you want, then create the conversation.
            </Text>
          </View>
        ) : null}
        <View style={styles.stack}>
          {props.directoryUsers.length ? (
            props.directoryUsers.map((user) => {
              const isSelected = props.selectedChatParticipantIds.includes(user.id);
              return (
                <Pressable
                  key={user.id}
                  accessibilityRole="button"
                  onPress={() => {
                    props.onToggleParticipant(user.id);
                  }}
                  style={({ pressed }) => [
                    styles.directoryCard,
                    isSelected ? styles.directoryCardActive : null,
                    pressed ? styles.pressed : null
                  ]}
                >
                  <View style={styles.directoryCopy}>
                    <Text style={styles.directoryName}>{user.displayName}</Text>
                    <Text style={styles.directoryMeta}>
                      {user.homeCity} | {user.experienceLevel}
                    </Text>
                  </View>
                  <Text style={styles.directoryAction}>{isSelected ? "Selected" : "Add"}</Text>
                </Pressable>
              );
            })
          ) : (
            <View style={styles.stack}>
              <Text style={styles.emptyState}>No directory results yet. Refresh to load athletes and coaches.</Text>
              {!props.myClubs.length ? (
                <ActionButton label="Open Team Hub" onPress={props.onBrowseTeams} tone="secondary" />
              ) : null}
            </View>
          )}
        </View>
        <View style={styles.inlineActions}>
          <ActionButton label="Close" onPress={props.onCloseComposer} tone="secondary" />
          <ActionButton
            disabled={props.isConversationCreating || !props.selectedChatParticipantIds.length}
            label={props.isConversationCreating ? "Creating..." : "Create Conversation"}
            onPress={props.onCreateConversation}
          />
        </View>
      </View>
    </SectionCard>
  ) : null;

  return (
    <FlatList
      data={visibleConversations}
      keyExtractor={(conversation) => conversation.id}
      renderItem={({ item: conversation }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            props.onSelectConversation(conversation.id);
          }}
          style={({ pressed }) => [styles.conversationCard, pressed ? styles.pressed : null]}
        >
          <View style={styles.conversationHeader}>
            <Text style={styles.conversationTitle}>{conversation.title}</Text>
            {conversation.unreadCount > 0 ? <Text style={styles.unreadBadge}>{conversation.unreadCount} new</Text> : null}
          </View>
          <Text style={styles.conversationMeta}>{formatConversationSubtitle(conversation)}</Text>
          <View style={styles.conversationMetaRow}>
            <Text style={styles.conversationMetaTag}>
              {conversation.type === "recruiting" ? "Recruiting" : "Team"}
            </Text>
            {formatConversationTimestamp(conversation.latestMessage?.createdAt ?? conversation.updatedAt) ? (
              <Text style={styles.conversationMetaTime}>
                {formatConversationTimestamp(conversation.latestMessage?.createdAt ?? conversation.updatedAt)}
              </Text>
            ) : null}
          </View>
          {conversation.latestMessage ? (
            <Text style={styles.conversationPreview}>
              {conversation.latestMessage.senderName}: {conversation.latestMessage.body}
            </Text>
          ) : (
            <Text style={styles.conversationPreview}>No messages yet.</Text>
          )}
        </Pressable>
      )}
      ListHeaderComponent={inboxHeader}
      ListEmptyComponent={
        <StatusPanel
          title="No conversations"
          body={
            conversationSearch.trim()
              ? "No conversations match the current search."
              : inboxFilter === "all"
                ? "Use New Chat in the header to start a conversation."
                : `No ${inboxFilter} conversations right now.`
          }
        />
      }
      ListFooterComponent={inboxFooter}
      ItemSeparatorComponent={() => <View style={styles.listSpacer} />}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      removeClippedSubviews
      windowSize={6}
      initialNumToRender={8}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  threadSubtitle: { color: "#94A3B8", fontSize: 12, fontWeight: "600", lineHeight: 18 },
  threadMeta: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
  stack: { gap: 12 },
  listSpacer: { height: 12 },
  inlineActions: { gap: 10 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryGrid: { gap: 10 },
  summaryCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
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
    fontSize: 20,
    fontWeight: "800"
  },
  summaryMeta: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  filterChip: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  filterChipActive: {
    backgroundColor: "#1D4ED8",
    borderColor: "#60A5FA",
    color: "#F8FAFC"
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
  conversationHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  conversationTitle: {
    color: "#F8FAFC",
    flex: 1,
    fontSize: 15,
    fontWeight: "800"
  },
  unreadBadge: {
    backgroundColor: "#1D4ED8",
    borderColor: "#60A5FA",
    borderRadius: 999,
    borderWidth: 1,
    color: "#EFF6FF",
    fontSize: 11,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  conversationMeta: {
    color: "#7DD3FC",
    fontSize: 12,
    lineHeight: 18
  },
  conversationMetaRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between"
  },
  conversationMetaTag: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  conversationMetaTime: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600"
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
  selectionSummaryCard: {
    backgroundColor: "#111827",
    borderColor: "#1D4ED8",
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  selectionSummaryTitle: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "800"
  },
  selectionSummaryBody: {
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
