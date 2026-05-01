import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMobileRuntimeConfig } from "../../config";
import { ActionButton } from "../home/action-button";
import { StatusPanel } from "../home/status-panel";
import { SectionCard } from "./section-card";
import { SocialPostCard } from "./social-post-card";
function formatAttachmentMeta(draft) {
    if (!draft) {
        return null;
    }
    const pieces = [draft.mimeType, draft.sizeBytes ? `${Math.round(draft.sizeBytes / 1024)} KB` : undefined].filter(Boolean);
    return pieces.length ? pieces.join(" • ") : null;
}
export function SocialScreen(props) {
    const runtimeConfig = useMobileRuntimeConfig();
    const isReleaseVariant = runtimeConfig.isReleasePresentation;
    const attachmentMeta = formatAttachmentMeta(props.attachmentDraft);
    return (_jsxs(ScrollView, { contentContainerStyle: styles.content, children: [_jsx(Text, { style: styles.title, children: "Social Feed" }), props.isComposerOpen ? (_jsx(SectionCard, { title: "Share Update", subtitle: isReleaseVariant ? undefined : "Write a post and add a photo if you want.", children: _jsxs(View, { style: styles.stack, children: [_jsx(TextInput, { multiline: true, onChangeText: props.onChangeContent, placeholder: "What changed today in training, racing, or recovery?", placeholderTextColor: "#64748B", style: [styles.input, styles.multilineInput], value: props.content }), _jsx(TextInput, { onChangeText: props.onChangeResult, placeholder: "Optional result highlight", placeholderTextColor: "#64748B", style: styles.input, value: props.result }), _jsx(TextInput, { onChangeText: props.onChangeTags, placeholder: "Comma-separated tags", placeholderTextColor: "#64748B", style: styles.input, value: props.tags }), _jsx(View, { style: styles.chipRow, children: ["team", "public", "coaches"].map((visibility) => (_jsx(Text, { onPress: () => props.onChangeVisibility(visibility), style: [styles.chip, props.visibility === visibility ? styles.chipActive : null], children: visibility }, visibility))) }), _jsxs(View, { style: styles.actionRow, children: [_jsx(ActionButton, { label: "Add Photo", onPress: props.onPickAttachmentMedia, tone: "secondary" }), props.attachmentDraft ? _jsx(ActionButton, { label: "Clear Photo", onPress: props.onClearAttachment, tone: "secondary" }) : null] }), props.attachmentDraft ? (_jsxs(View, { style: styles.attachmentCard, children: [_jsx(Text, { style: styles.attachmentName, children: props.attachmentDraft.name }), attachmentMeta ? _jsx(Text, { style: styles.attachmentMeta, children: attachmentMeta }) : null] })) : null, !isReleaseVariant ? (_jsx(TextInput, { onChangeText: props.onChangeReportDetails, placeholder: "Optional report note", placeholderTextColor: "#64748B", style: styles.input, value: props.reportDetails })) : null, _jsxs(View, { style: styles.actionRow, children: [_jsx(ActionButton, { label: "Close", onPress: props.onCloseComposer, tone: "secondary" }), _jsx(ActionButton, { disabled: props.isPosting || !props.content.trim(), label: props.isPosting ? "Posting..." : "Publish Update", onPress: props.onSubmit })] })] }) })) : null, props.posts.length ? (_jsx(View, { style: styles.stack, children: props.posts.map((post) => (_jsx(SocialPostCard, { post: post, comments: props.socialCommentsByPost[post.id] ?? [], commentDraft: props.socialCommentDrafts[post.id] ?? "", isCommentsExpanded: props.expandedCommentPostIds.includes(post.id), isLiked: props.likedPostIds.includes(post.id), isSaved: props.savedPostIds.includes(post.id), isReposted: props.repostedPostIds.includes(post.id), canDelete: props.activeUserId === post.authorId, isDeleting: props.deletingPostId === post.id, canReport: props.activeUserId !== post.authorId, isReporting: props.reportingPostId === post.id, onToggleLike: () => props.onToggleLike(post.id), onToggleSave: () => props.onToggleSave(post.id), onToggleRepost: () => props.onToggleRepost(post.id), onToggleComments: () => props.onToggleComments(post.id), onChangeCommentDraft: (value) => props.onChangeCommentDraft(post.id, value), onAddComment: () => props.onAddComment(post.id), onDelete: () => props.onDeletePost(post.id), onReport: () => props.onReportPost(post.id) }, post.id))) })) : (_jsx(StatusPanel, { title: "No posts yet", body: "Create the first post from the top-right button." }))] }));
}
const styles = StyleSheet.create({
    content: { gap: 14, padding: 20 },
    title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
    stack: { gap: 12 },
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
