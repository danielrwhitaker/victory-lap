import React from "react";
import { StyleSheet, Text, View } from "react-native";

type StatusPanelProps = {
  title: string;
  body: string;
  tone?: "info" | "success" | "warning";
  eyebrow?: string;
};

const TONE_STYLES = {
  info: {
    borderColor: "#243041",
    badgeBackgroundColor: "#172554",
    badgeTextColor: "#BFDBFE",
    accentColor: "#60A5FA"
  },
  success: {
    borderColor: "#1F4332",
    badgeBackgroundColor: "#0F2E20",
    badgeTextColor: "#BBF7D0",
    accentColor: "#4ADE80"
  },
  warning: {
    borderColor: "#4A3415",
    badgeBackgroundColor: "#2A1A05",
    badgeTextColor: "#FDE68A",
    accentColor: "#F59E0B"
  }
} as const;

export function StatusPanel({
  title,
  body,
  tone = "info",
  eyebrow = "Guidance"
}: StatusPanelProps): React.JSX.Element {
  const palette = TONE_STYLES[tone];

  return (
    <View style={[styles.panel, { borderColor: palette.borderColor }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: palette.badgeBackgroundColor }]}>
          <Text style={[styles.badgeText, { color: palette.badgeTextColor }]}>{eyebrow}</Text>
        </View>
        <View style={[styles.headerRule, { backgroundColor: palette.accentColor }]} />
      </View>
      <View style={styles.contentRow}>
        <View style={[styles.accentBar, { backgroundColor: palette.accentColor }]} />
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#243041"
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  headerRule: {
    flex: 1,
    height: 2,
    borderRadius: 999,
    opacity: 0.75
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12
  },
  accentBar: {
    width: 4,
    borderRadius: 999
  },
  copy: {
    flex: 1,
    gap: 8
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "800"
  },
  body: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 20
  }
});
