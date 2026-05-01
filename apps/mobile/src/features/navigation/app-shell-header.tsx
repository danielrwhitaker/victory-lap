import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type AppShellHeaderProps = {
  title: string;
  subtitle?: string;
  contextLabel?: string;
  onOpenMenu: () => void;
  utilityActionIcon?: keyof typeof Ionicons.glyphMap;
  utilityActionLabel?: string;
  onPressUtilityAction?: () => void;
  rightActionIcon?: keyof typeof Ionicons.glyphMap;
  rightActionLabel?: string;
  rightActionBadgeCount?: number;
  onPressRightAction?: () => void;
};

export function AppShellHeader({
  title,
  subtitle,
  contextLabel,
  onOpenMenu,
  utilityActionIcon,
  utilityActionLabel,
  onPressUtilityAction,
  rightActionIcon,
  rightActionLabel,
  rightActionBadgeCount,
  onPressRightAction
}: AppShellHeaderProps): React.JSX.Element {
  return (
    <View style={styles.shell}>
      <Pressable accessibilityRole="button" onPress={onOpenMenu} style={styles.menuButton}>
        <Ionicons color="#F8FAFC" name="menu" size={20} />
      </Pressable>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {contextLabel ? (
            <View style={styles.contextChip}>
              <Text numberOfLines={1} style={styles.contextChipLabel}>
                {contextLabel}
              </Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.actionRow}>
        {utilityActionIcon && onPressUtilityAction ? (
          <Pressable
            accessibilityLabel={utilityActionLabel}
            accessibilityRole="button"
            onPress={onPressUtilityAction}
            style={styles.actionButton}
          >
            <Ionicons color="#F8FAFC" name={utilityActionIcon} size={20} />
          </Pressable>
        ) : null}
        {rightActionIcon && onPressRightAction ? (
          <Pressable
            accessibilityLabel={rightActionLabel}
            accessibilityRole="button"
            onPress={onPressRightAction}
            style={styles.actionButton}
          >
            <Ionicons color="#F8FAFC" name={rightActionIcon} size={20} />
            {rightActionBadgeCount && rightActionBadgeCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeLabel}>{rightActionBadgeCount > 9 ? "9+" : String(rightActionBadgeCount)}</Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    alignItems: "center",
    backgroundColor: "#0B1220",
    borderBottomColor: "#1E293B",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  menuButton: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 12,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  actionButton: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 12,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    position: "relative",
    width: 40
  },
  actionRow: {
    flexDirection: "row",
    gap: 8
  },
  badge: {
    alignItems: "center",
    backgroundColor: "#F97316",
    borderColor: "#0B1220",
    borderRadius: 9,
    borderWidth: 2,
    justifyContent: "center",
    minWidth: 18,
    paddingHorizontal: 4,
    position: "absolute",
    right: -3,
    top: -4
  },
  badgeLabel: {
    color: "#FFF7ED",
    fontSize: 10,
    fontWeight: "800"
  },
  copy: {
    flex: 1,
    gap: 1
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  title: {
    color: "#F8FAFC",
    flexShrink: 1,
    fontSize: 17,
    fontWeight: "800"
  },
  contextChip: {
    backgroundColor: "#1E293B",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  contextChipLabel: {
    color: "#CBD5E1",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase"
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600"
  }
});
