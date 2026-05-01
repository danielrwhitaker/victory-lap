import React from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { SocialPost } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

type SocialComment = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
};

type SocialPostView = SocialPost & {
  previewMediaUri?: string;
  previewMediaName?: string;
  previewMediaType?: string;
  sourceType?: "social" | "strava";
  sourceLabel?: string;
  activitySportType?: "run" | "trail_run" | "walk";
  activityDistanceLabel?: string;
  activityPaceLabel?: string;
  activityElevationLabel?: string;
  activityHeartRateLabel?: string;
  activityMovingTimeLabel?: string;
  activityElapsedTimeLabel?: string;
  activityVisibilityLabel?: string;
};

type SocialPostCardProps = {
  post: SocialPostView;
  comments: SocialComment[];
  commentDraft: string;
  isCommentsExpanded: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isReposted: boolean;
  canDelete?: boolean;
  isDeleting?: boolean;
  canReport?: boolean;
  isReporting?: boolean;
  onOpen?: () => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onToggleRepost: () => void;
  onToggleComments: () => void;
  onChangeCommentDraft: (value: string) => void;
  onAddComment: () => void;
  onDelete?: () => void;
  onReport?: () => void;
};

function getActivityIconName(sportType?: SocialPostView["activitySportType"]): React.ComponentProps<typeof Ionicons>["name"] {
  if (sportType === "trail_run") {
    return "map-outline";
  }
  if (sportType === "walk") {
    return "walk-outline";
  }
  return "footsteps-outline";
}

function getActivityLabel(sportType?: SocialPostView["activitySportType"]): string {
  if (sportType === "trail_run") {
    return "Trail Run";
  }
  if (sportType === "walk") {
    return "Walk";
  }
  return "Run";
}

export function SocialPostCard({
  post,
  comments,
  commentDraft,
  isCommentsExpanded,
  isLiked,
  isSaved,
  isReposted,
  canDelete = false,
  isDeleting = false,
  canReport = false,
  isReporting = false,
  onOpen,
  onToggleLike,
  onToggleSave,
  onToggleRepost,
  onToggleComments,
  onChangeCommentDraft,
  onAddComment,
  onDelete,
  onReport
}: SocialPostCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.author}>{post.authorName}</Text>
        <Text style={styles.meta}>
          {[post.sourceLabel, post.teamName ?? "Open feed", new Date(post.createdAt).toLocaleString()].filter(Boolean).join(" | ")}
        </Text>
      </View>
      {post.sourceType === "strava" ? (
        <View style={styles.activityBanner}>
          <View style={styles.activityBannerHeader}>
            <Ionicons color="#FC4C02" name={getActivityIconName(post.activitySportType)} size={18} />
            <Text style={styles.activityBannerTitle}>{getActivityLabel(post.activitySportType)}</Text>
          </View>
          <View style={styles.activityStatsRow}>
            {post.activityDistanceLabel ? <Text style={styles.activityStatChip}>{post.activityDistanceLabel}</Text> : null}
            {post.activityPaceLabel ? <Text style={styles.activityStatChip}>{post.activityPaceLabel}</Text> : null}
            {post.activityElevationLabel ? <Text style={styles.activityStatChip}>{post.activityElevationLabel}</Text> : null}
            {post.activityHeartRateLabel ? <Text style={styles.activityStatChip}>{post.activityHeartRateLabel}</Text> : null}
          </View>
          {post.activityMovingTimeLabel || post.activityElapsedTimeLabel || post.activityVisibilityLabel ? (
            <View style={styles.activityDetailGrid}>
              {post.activityMovingTimeLabel ? (
                <View style={styles.activityDetailCard}>
                  <Text style={styles.activityDetailLabel}>Moving Time</Text>
                  <Text style={styles.activityDetailValue}>{post.activityMovingTimeLabel}</Text>
                </View>
              ) : null}
              {post.activityElapsedTimeLabel ? (
                <View style={styles.activityDetailCard}>
                  <Text style={styles.activityDetailLabel}>Elapsed</Text>
                  <Text style={styles.activityDetailValue}>{post.activityElapsedTimeLabel}</Text>
                </View>
              ) : null}
              {post.activityVisibilityLabel ? (
                <View style={styles.activityDetailCard}>
                  <Text style={styles.activityDetailLabel}>Visibility</Text>
                  <Text style={styles.activityDetailValue}>{post.activityVisibilityLabel}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {post.highlightedResult ? <Text style={styles.highlight}>{post.highlightedResult}</Text> : null}
      <Text style={styles.body}>{post.content}</Text>
      {post.previewMediaUri ? <Image source={{ uri: post.previewMediaUri }} style={styles.previewImage} /> : null}
      <Text style={styles.tags}>{post.tags.length ? post.tags.map((tag) => `#${tag}`).join(" ") : "No tags"}</Text>
      <View style={styles.actionRow}>
        <Pressable accessibilityRole="button" onPress={onToggleLike} style={styles.actionChip}>
          <Ionicons color={isLiked ? "#F97316" : "#CBD5E1"} name={isLiked ? "heart" : "heart-outline"} size={14} />
          <Text style={styles.actionText}>{post.likeCount}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onToggleComments} style={styles.actionChip}>
          <Ionicons color="#CBD5E1" name="chatbubble-outline" size={14} />
          <Text style={styles.actionText}>{post.commentCount}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onToggleSave} style={styles.actionChip}>
          <Ionicons color={isSaved ? "#F97316" : "#CBD5E1"} name={isSaved ? "bookmark" : "bookmark-outline"} size={14} />
          <Text style={styles.actionText}>Save</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onToggleRepost} style={styles.actionChip}>
          <Ionicons color={isReposted ? "#F97316" : "#CBD5E1"} name="repeat" size={14} />
          <Text style={styles.actionText}>Repost</Text>
        </Pressable>
      </View>
      {isCommentsExpanded ? (
        <View style={styles.commentsCard}>
          {comments.length ? (
            comments.map((comment) => (
              <View key={comment.id} style={styles.commentRow}>
                <Text style={styles.commentAuthor}>{comment.authorName}</Text>
                <Text style={styles.commentBody}>{comment.body}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.commentHint}>No comments yet.</Text>
          )}
          <TextInput
            value={commentDraft}
            onChangeText={onChangeCommentDraft}
            placeholder="Add a comment"
            placeholderTextColor="#64748B"
            style={styles.input}
          />
          <ActionButton label="Post Comment" onPress={onAddComment} tone="secondary" />
        </View>
      ) : null}
      <View style={styles.footerActions}>
        {onOpen ? <ActionButton label={post.sourceType === "strava" ? "Open Activity" : "Open Post"} onPress={onOpen} tone="secondary" /> : null}
        {canDelete && onDelete ? (
          <ActionButton
            label={isDeleting ? "Removing..." : "Remove Post"}
            onPress={onDelete}
            disabled={isDeleting}
            tone="secondary"
          />
        ) : null}
        {canReport && onReport ? (
          <ActionButton
            label={isReporting ? "Reporting..." : "Report Post"}
            onPress={onReport}
            disabled={isReporting}
            tone="secondary"
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  header: { gap: 4 },
  author: { color: "#F8FAFC", fontSize: 16, fontWeight: "800" },
  meta: { color: "#94A3B8", fontSize: 12 },
  activityBanner: {
    backgroundColor: "#0F172A",
    borderColor: "#1E293B",
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  activityBannerHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  activityBannerTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "800"
  },
  activityStatsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  activityDetailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  activityDetailCard: {
    backgroundColor: "#111827",
    borderColor: "#1E293B",
    borderRadius: 12,
    borderWidth: 1,
    gap: 3,
    minWidth: 96,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  activityDetailLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  activityDetailValue: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "800"
  },
  activityStatChip: {
    backgroundColor: "#111827",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    color: "#E2E8F0",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  highlight: { color: "#FDBA74", fontSize: 13, fontWeight: "700" },
  body: { color: "#E2E8F0", fontSize: 14, lineHeight: 21 },
  previewImage: { borderRadius: 14, height: 220, width: "100%" },
  tags: { color: "#7DD3FC", fontSize: 12 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionChip: {
    alignItems: "center",
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  actionText: { color: "#CBD5E1", fontSize: 12, fontWeight: "700" },
  commentsCard: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 12
  },
  footerActions: {
    gap: 8
  },
  commentRow: { gap: 2 },
  commentAuthor: { color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  commentBody: { color: "#CBD5E1", fontSize: 13, lineHeight: 18 },
  commentHint: { color: "#94A3B8", fontSize: 12 },
  input: {
    backgroundColor: "#111827",
    borderColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 10
  }
});
