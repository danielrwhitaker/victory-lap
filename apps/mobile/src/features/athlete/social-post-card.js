import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ActionButton } from "../home/action-button";
export function SocialPostCard({ post, comments, commentDraft, isCommentsExpanded, isLiked, isSaved, isReposted, canDelete = false, isDeleting = false, canReport = false, isReporting = false, onToggleLike, onToggleSave, onToggleRepost, onToggleComments, onChangeCommentDraft, onAddComment, onDelete, onReport }) {
    return (_jsxs(View, { style: styles.card, children: [_jsxs(View, { style: styles.header, children: [_jsx(Text, { style: styles.author, children: post.authorName }), _jsxs(Text, { style: styles.meta, children: [post.teamName ?? "Open feed", " | ", new Date(post.createdAt).toLocaleString()] })] }), post.highlightedResult ? _jsx(Text, { style: styles.highlight, children: post.highlightedResult }) : null, _jsx(Text, { style: styles.body, children: post.content }), post.previewMediaUri ? _jsx(Image, { source: { uri: post.previewMediaUri }, style: styles.previewImage }) : null, _jsx(Text, { style: styles.tags, children: post.tags.length ? post.tags.map((tag) => `#${tag}`).join(" ") : "No tags" }), _jsxs(View, { style: styles.actionRow, children: [_jsxs(Pressable, { accessibilityRole: "button", onPress: onToggleLike, style: styles.actionChip, children: [_jsx(Ionicons, { color: isLiked ? "#F97316" : "#CBD5E1", name: isLiked ? "heart" : "heart-outline", size: 14 }), _jsx(Text, { style: styles.actionText, children: post.likeCount })] }), _jsxs(Pressable, { accessibilityRole: "button", onPress: onToggleComments, style: styles.actionChip, children: [_jsx(Ionicons, { color: "#CBD5E1", name: "chatbubble-outline", size: 14 }), _jsx(Text, { style: styles.actionText, children: post.commentCount })] }), _jsxs(Pressable, { accessibilityRole: "button", onPress: onToggleSave, style: styles.actionChip, children: [_jsx(Ionicons, { color: isSaved ? "#F97316" : "#CBD5E1", name: isSaved ? "bookmark" : "bookmark-outline", size: 14 }), _jsx(Text, { style: styles.actionText, children: "Save" })] }), _jsxs(Pressable, { accessibilityRole: "button", onPress: onToggleRepost, style: styles.actionChip, children: [_jsx(Ionicons, { color: isReposted ? "#F97316" : "#CBD5E1", name: "repeat", size: 14 }), _jsx(Text, { style: styles.actionText, children: "Repost" })] })] }), isCommentsExpanded ? (_jsxs(View, { style: styles.commentsCard, children: [comments.length ? (comments.map((comment) => (_jsxs(View, { style: styles.commentRow, children: [_jsx(Text, { style: styles.commentAuthor, children: comment.authorName }), _jsx(Text, { style: styles.commentBody, children: comment.body })] }, comment.id)))) : (_jsx(Text, { style: styles.commentHint, children: "No comments yet." })), _jsx(TextInput, { value: commentDraft, onChangeText: onChangeCommentDraft, placeholder: "Add a comment", placeholderTextColor: "#64748B", style: styles.input }), _jsx(ActionButton, { label: "Post Comment", onPress: onAddComment, tone: "secondary" })] })) : null, _jsxs(View, { style: styles.footerActions, children: [canDelete && onDelete ? (_jsx(ActionButton, { label: isDeleting ? "Removing..." : "Remove Post", onPress: onDelete, disabled: isDeleting, tone: "secondary" })) : null, canReport && onReport ? (_jsx(ActionButton, { label: isReporting ? "Reporting..." : "Report Post", onPress: onReport, disabled: isReporting, tone: "secondary" })) : null] })] }));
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
