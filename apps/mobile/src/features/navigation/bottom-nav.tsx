import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export type AppTab =
  | "dashboard"
  | "team"
  | "assignments"
  | "chat"
  | "social"
  | "recruiting"
  | "deals"
  | "admin"
  | "dev"
  | "profile";

type BottomNavProps = {
  activeTab: AppTab;
  coachModeEnabled?: boolean;
  badgeCounts?: Partial<Record<AppTab, number>>;
  onChangeTab: (tab: AppTab) => void;
};

const athleteTabs: Array<{ id: AppTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { id: "dashboard", label: "Home", icon: "home" },
  { id: "chat", label: "Chat", icon: "chatbubble-ellipses" },
  { id: "social", label: "Social", icon: "people" },
  { id: "recruiting", label: "Programs", icon: "trending-up" },
  { id: "profile", label: "Profile", icon: "person" }
];

const coachTabs: Array<{ id: AppTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { id: "dashboard", label: "Home", icon: "grid" },
  { id: "team", label: "Team", icon: "people" },
  { id: "assignments", label: "Assignments", icon: "clipboard" },
  { id: "chat", label: "Chat", icon: "chatbubble-ellipses" },
  { id: "profile", label: "Profile", icon: "person" }
];

export function BottomNav({ activeTab, coachModeEnabled = false, badgeCounts, onChangeTab }: BottomNavProps): React.JSX.Element {
  const tabs = coachModeEnabled ? coachTabs : athleteTabs;

  return (
    <View style={styles.shell}>
      {tabs.map((tab) => {
        const badgeCount = badgeCounts?.[tab.id] ?? 0;

        return (
          <Pressable
            key={tab.id}
            onPress={() => {
              onChangeTab(tab.id);
            }}
            style={[styles.tab, activeTab === tab.id ? styles.tabActive : null]}
          >
            <View style={styles.iconWrap}>
              <Ionicons color={activeTab === tab.id ? "#F8FAFC" : "#94A3B8"} name={tab.icon} size={17} />
              {badgeCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badgeCount > 99 ? "99+" : String(badgeCount)}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, activeTab === tab.id ? styles.labelActive : null]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    backgroundColor: "#0B1220",
    borderTopColor: "#1E293B",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 14,
    paddingHorizontal: 10,
    paddingTop: 10
  },
  tab: {
    alignItems: "center",
    borderRadius: 16,
    flex: 1,
    gap: 4,
    paddingVertical: 8
  },
  tabActive: {
    backgroundColor: "#1E293B"
  },
  iconWrap: {
    minHeight: 22,
    justifyContent: "center"
  },
  label: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "700"
  },
  labelActive: {
    color: "#F8FAFC"
  },
  badge: {
    backgroundColor: "#F97316",
    borderRadius: 999,
    minWidth: 16,
    paddingHorizontal: 4,
    paddingVertical: 1,
    position: "absolute",
    right: -10,
    top: -5
  },
  badgeText: {
    color: "#FFF7ED",
    fontSize: 9,
    fontWeight: "800",
    textAlign: "center"
  }
});
