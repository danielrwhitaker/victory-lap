import React, { useDeferredValue, useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { SocialPost } from "@victorylap/domain";
import { useMobileRuntimeConfig } from "../../config";
import { ActivityDetailCard } from "../activities/activity-detail-card";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
import { SocialPostCard } from "./social-post-card";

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

type FeedFilter = "all" | "posts" | "activities";
type VisibilityFilter = "all" | "team" | "public" | "coaches";

type AttachmentDraft = {
  name: string;
  mimeType?: string;
  sizeBytes?: number;
};

type SocialScreenProps = {
  activeUserId: string | null;
  posts: SocialPostView[];
  content: string;
  result: string;
  tags: string;
  visibility: "team" | "public" | "coaches";
  isPosting: boolean;
  reportDetails: string;
  reportingPostId: string | null;
  deletingPostId: string | null;
  isComposerOpen: boolean;
  attachmentDraft?: AttachmentDraft;
  likedPostIds: string[];
  savedPostIds: string[];
  repostedPostIds: string[];
  expandedCommentPostIds: string[];
  socialCommentsByPost: Record<string, SocialComment[]>;
  socialCommentDrafts: Record<string, string>;
  onCloseComposer: () => void;
  onChangeContent: (value: string) => void;
  onChangeResult: (value: string) => void;
  onChangeTags: (value: string) => void;
  onChangeVisibility: (value: "team" | "public" | "coaches") => void;
  onChangeReportDetails: (value: string) => void;
  onPickAttachmentMedia: () => void;
  onClearAttachment: () => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleRepost: (postId: string) => void;
  onToggleComments: (postId: string) => void;
  onChangeCommentDraft: (postId: string, value: string) => void;
  onAddComment: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onSubmit: () => void;
  onReportPost: (postId: string) => void;
};

function formatAttachmentMeta(draft?: AttachmentDraft): string | null {
  if (!draft) {
    return null;
  }

  const pieces = [draft.mimeType, draft.sizeBytes ? `${Math.round(draft.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
  return pieces.length ? pieces.join(" | ") : null;
}

export function SocialScreen(props: SocialScreenProps): React.JSX.Element {
  const runtimeConfig = useMobileRuntimeConfig();
  const isReleaseVariant = runtimeConfig.isReleasePresentation;
  const attachmentMeta = formatAttachmentMeta(props.attachmentDraft);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
  const [feedSearch, setFeedSearch] = useState("");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const selectedPost = useMemo(
    () => props.posts.find((post) => post.id === selectedPostId) ?? null,
    [props.posts, selectedPostId]
  );
  const deferredPosts = useDeferredValue(props.posts);
  const feedSummary = useMemo(
    () => ({
      posts: props.posts.filter((post) => post.sourceType !== "strava").length,
      activities: props.posts.filter((post) => post.sourceType === "strava").length,
      public: props.posts.filter((post) => post.visibility === "public").length
    }),
    [props.posts]
  );
  const visiblePosts = useMemo(
    () =>
      deferredPosts.filter((post) => {
        if (feedFilter === "posts" && post.sourceType === "strava") {
          return false;
        }
        if (feedFilter === "activities" && post.sourceType !== "strava") {
          return false;
        }
        if (visibilityFilter !== "all" && post.visibility !== visibilityFilter) {
          return false;
        }
        if (feedSearch.trim()) {
          const normalizedSearch = feedSearch.trim().toLowerCase();
          const haystack = [
            post.authorName,
            post.content,
            post.highlightedResult,
            post.sourceLabel,
            ...(post.tags ?? [])
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          if (!haystack.includes(normalizedSearch)) {
            return false;
          }
        }
        return true;
      }),
    [deferredPosts, feedFilter, feedSearch, visibilityFilter]
  );

  if (selectedPost) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ActionButton label="Back to Feed" onPress={() => setSelectedPostId(null)} tone="secondary" />
        {selectedPost.sourceType === "strava" ? (
          <ActivityDetailCard
            title={selectedPost.highlightedResult ?? selectedPost.content}
            providerLabel={selectedPost.sourceLabel ?? "Strava Activity"}
            startedAtLabel={new Date(selectedPost.createdAt).toLocaleString()}
            sportType={selectedPost.activitySportType}
            summary={selectedPost.highlightedResult ?? "Imported activity shown inside the social feed."}
            imageUri={selectedPost.previewMediaUri}
            body={selectedPost.content}
            tags={selectedPost.tags}
            metrics={[
              ...(selectedPost.activityDistanceLabel
                ? [{ label: "Distance", value: selectedPost.activityDistanceLabel }]
                : []),
              ...(selectedPost.activityPaceLabel ? [{ label: "Pace", value: selectedPost.activityPaceLabel }] : []),
              ...(selectedPost.activityMovingTimeLabel
                ? [{ label: "Moving Time", value: selectedPost.activityMovingTimeLabel }]
                : []),
              ...(selectedPost.activityElapsedTimeLabel
                ? [{ label: "Elapsed", value: selectedPost.activityElapsedTimeLabel }]
                : []),
              ...(selectedPost.activityElevationLabel
                ? [{ label: "Elevation", value: selectedPost.activityElevationLabel }]
                : []),
              ...(selectedPost.activityHeartRateLabel
                ? [{ label: "Avg HR", value: selectedPost.activityHeartRateLabel }]
                : []),
              ...(selectedPost.activityVisibilityLabel
                ? [{ label: "Visibility", value: selectedPost.activityVisibilityLabel }]
                : [])
            ]}
          />
        ) : null}
        <SocialPostCard
          post={selectedPost}
          comments={props.socialCommentsByPost[selectedPost.id] ?? []}
          commentDraft={props.socialCommentDrafts[selectedPost.id] ?? ""}
          isCommentsExpanded
          isLiked={props.likedPostIds.includes(selectedPost.id)}
          isSaved={props.savedPostIds.includes(selectedPost.id)}
          isReposted={props.repostedPostIds.includes(selectedPost.id)}
          canDelete={props.activeUserId === selectedPost.authorId && selectedPost.sourceType !== "strava"}
          isDeleting={props.deletingPostId === selectedPost.id}
          canReport={props.activeUserId !== selectedPost.authorId}
          isReporting={props.reportingPostId === selectedPost.id}
          onToggleLike={() => props.onToggleLike(selectedPost.id)}
          onToggleSave={() => props.onToggleSave(selectedPost.id)}
          onToggleRepost={() => props.onToggleRepost(selectedPost.id)}
          onToggleComments={() => props.onToggleComments(selectedPost.id)}
          onChangeCommentDraft={(value) => props.onChangeCommentDraft(selectedPost.id, value)}
          onAddComment={() => props.onAddComment(selectedPost.id)}
          onDelete={() => props.onDeletePost(selectedPost.id)}
          onReport={() => props.onReportPost(selectedPost.id)}
        />
      </ScrollView>
    );
  }

  const feedHeader = (
    <View style={styles.stack}>
      <Text style={styles.title}>Social Feed</Text>
      <Text style={styles.subtitle}>Posts and synced activity in one timeline.</Text>
      <View style={styles.filterRow}>
        {([
          { id: "all", label: "All" },
          { id: "posts", label: "Posts" },
          { id: "activities", label: "Activities" }
        ] as const).map((option) => (
          <Text
            key={option.id}
            onPress={() => setFeedFilter(option.id)}
            style={[styles.filterChip, feedFilter === option.id ? styles.filterChipActive : null]}
          >
            {option.label}
          </Text>
        ))}
      </View>
      <View style={styles.filterRow}>
        {([
          { id: "all", label: "Any Visibility" },
          { id: "team", label: "Team" },
          { id: "public", label: "Public" },
          { id: "coaches", label: "Coaches" }
        ] as const).map((option) => (
          <Text
            key={option.id}
            onPress={() => setVisibilityFilter(option.id)}
            style={[styles.filterChip, visibilityFilter === option.id ? styles.filterChipActive : null]}
          >
            {option.label}
          </Text>
        ))}
      </View>
      <View style={styles.metricGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Posts</Text>
          <Text style={styles.metricValue}>{feedSummary.posts}</Text>
          <Text style={styles.metricMeta}>authored updates</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Activities</Text>
          <Text style={styles.metricValue}>{feedSummary.activities}</Text>
          <Text style={styles.metricMeta}>synced Strava entries</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Public</Text>
          <Text style={styles.metricValue}>{feedSummary.public}</Text>
          <Text style={styles.metricMeta}>visible outside the team</Text>
        </View>
      </View>
      <TextInput
        onChangeText={setFeedSearch}
        placeholder="Search author, caption, result, tag, or source"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={feedSearch}
      />
      <Text style={styles.helperText}>
        Showing {visiblePosts.length} of {props.posts.length}.
      </Text>
      {props.isComposerOpen ? (
        <SectionCard title="Share Update" subtitle={isReleaseVariant ? undefined : "Write a post and optionally attach a photo."}>
          <View style={styles.stack}>
            <TextInput
              multiline
              onChangeText={props.onChangeContent}
              placeholder="What changed today in training, racing, or recovery?"
              placeholderTextColor="#64748B"
              style={[styles.input, styles.multilineInput]}
              value={props.content}
            />
            <TextInput
              onChangeText={props.onChangeResult}
              placeholder="Optional result highlight"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.result}
            />
            <TextInput
              onChangeText={props.onChangeTags}
              placeholder="Comma-separated tags"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.tags}
            />
            <View style={styles.chipRow}>
              {(["team", "public", "coaches"] as const).map((visibility) => (
                <Text
                  key={visibility}
                  onPress={() => props.onChangeVisibility(visibility)}
                  style={[styles.chip, props.visibility === visibility ? styles.chipActive : null]}
                >
                  {visibility}
                </Text>
              ))}
            </View>
            <View style={styles.actionRow}>
              <ActionButton label="Add Photo" onPress={props.onPickAttachmentMedia} tone="secondary" />
              {props.attachmentDraft ? <ActionButton label="Clear Photo" onPress={props.onClearAttachment} tone="secondary" /> : null}
            </View>
            {props.attachmentDraft ? (
              <View style={styles.attachmentCard}>
                <Text style={styles.attachmentName}>{props.attachmentDraft.name}</Text>
                {attachmentMeta ? <Text style={styles.attachmentMeta}>{attachmentMeta}</Text> : null}
              </View>
            ) : null}
            {!isReleaseVariant ? (
              <TextInput
                onChangeText={props.onChangeReportDetails}
                placeholder="Optional report note"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={props.reportDetails}
              />
            ) : null}
            <View style={styles.actionRow}>
              <ActionButton label="Close" onPress={props.onCloseComposer} tone="secondary" />
              <ActionButton
                disabled={props.isPosting || !props.content.trim()}
                label={props.isPosting ? "Posting..." : "Publish Update"}
                onPress={props.onSubmit}
              />
            </View>
          </View>
        </SectionCard>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={visiblePosts}
      keyExtractor={(post) => post.id}
      renderItem={({ item: post }) => (
        <SocialPostCard
          post={post}
          comments={props.socialCommentsByPost[post.id] ?? []}
          commentDraft={props.socialCommentDrafts[post.id] ?? ""}
          isCommentsExpanded={props.expandedCommentPostIds.includes(post.id)}
          isLiked={props.likedPostIds.includes(post.id)}
          isSaved={props.savedPostIds.includes(post.id)}
          isReposted={props.repostedPostIds.includes(post.id)}
          canDelete={props.activeUserId === post.authorId && post.sourceType !== "strava"}
          isDeleting={props.deletingPostId === post.id}
          canReport={props.activeUserId !== post.authorId}
          isReporting={props.reportingPostId === post.id}
          onToggleLike={() => props.onToggleLike(post.id)}
          onToggleSave={() => props.onToggleSave(post.id)}
          onToggleRepost={() => props.onToggleRepost(post.id)}
          onToggleComments={() => props.onToggleComments(post.id)}
          onChangeCommentDraft={(value) => props.onChangeCommentDraft(post.id, value)}
          onAddComment={() => props.onAddComment(post.id)}
          onDelete={() => props.onDeletePost(post.id)}
          onReport={() => props.onReportPost(post.id)}
          onOpen={() => setSelectedPostId(post.id)}
        />
      )}
      ListHeaderComponent={feedHeader}
      ListEmptyComponent={
        <StatusPanel
          title={feedFilter === "activities" ? "No activities yet" : "No posts yet"}
          body={
            feedSearch.trim()
              ? "No feed items match the current search and filters."
              : feedFilter === "activities"
              ? visibilityFilter === "all"
                ? "Connect Strava or sync again to pull recent activity into the feed."
                : `No ${visibilityFilter} activities match the current filters.`
              : visibilityFilter === "all"
                ? "Use New Post in the header to share the first update."
                : `No ${visibilityFilter} posts match the current filters.`
          }
        />
      }
      ItemSeparatorComponent={() => <View style={styles.listSpacer} />}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      removeClippedSubviews
      windowSize={6}
      initialNumToRender={6}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  subtitle: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
  stack: { gap: 12 },
  listSpacer: { height: 12 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metricGrid: { gap: 10 },
  metricCard: {
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  metricValue: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "800"
  },
  metricMeta: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  helperText: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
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
  multilineInput: { minHeight: 100, textAlignVertical: "top" },
  chipRow: { gap: 8 },
  chip: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    color: "#CBD5E1",
    marginBottom: 8,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 8,
    textTransform: "capitalize"
  },
  chipActive: {
    backgroundColor: "#F97316",
    borderColor: "#F97316",
    color: "#FFF7ED"
  },
  actionRow: { gap: 10 },
  attachmentCard: {
    backgroundColor: "#111827",
    borderColor: "#1F2937",
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  attachmentName: { color: "#F8FAFC", fontSize: 14, fontWeight: "700" },
  attachmentMeta: { color: "#94A3B8", fontSize: 12 }
});
