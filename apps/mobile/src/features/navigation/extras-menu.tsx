import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { AppTab } from "./bottom-nav";

type ExtraItem = {
  id: AppTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  badgeCount?: number;
};

type ExtrasMenuProps = {
  visible: boolean;
  activeTab: AppTab;
  items: ExtraItem[];
  onClose: () => void;
  onSelect: (tab: AppTab) => void;
};

export function ExtrasMenu({ visible, activeTab, items, onClose, onSelect }: ExtrasMenuProps): React.JSX.Element {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.overlay}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Extras</Text>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
              <Ionicons color="#CBD5E1" name="close" size={18} />
            </Pressable>
          </View>
          <View style={styles.stack}>
            {items.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  onSelect(item.id);
                  onClose();
                }}
                style={[styles.item, activeTab === item.id ? styles.itemActive : null]}
              >
                <View style={styles.itemLabel}>
                  <Ionicons color={activeTab === item.id ? "#F8FAFC" : "#94A3B8"} name={item.icon} size={18} />
                  <Text style={[styles.itemText, activeTab === item.id ? styles.itemTextActive : null]}>
                    {item.label}
                  </Text>
                </View>
                {item.badgeCount ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.badgeCount > 99 ? "99+" : String(item.badgeCount)}</Text>
                  </View>
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: "rgba(2, 6, 23, 0.62)",
    flex: 1,
    justifyContent: "flex-start",
    paddingTop: 72
  },
  sheet: {
    alignSelf: "flex-start",
    backgroundColor: "#0F172A",
    borderColor: "#243041",
    borderRadius: 20,
    borderWidth: 1,
    marginLeft: 14,
    padding: 14,
    width: 264
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "800"
  },
  closeButton: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderRadius: 12,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  stack: {
    gap: 8
  },
  item: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  itemActive: {
    backgroundColor: "#1E293B"
  },
  itemLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  itemText: {
    color: "#CBD5E1",
    fontSize: 14,
    fontWeight: "700"
  },
  itemTextActive: {
    color: "#F8FAFC"
  },
  badge: {
    backgroundColor: "#F97316",
    borderRadius: 999,
    minWidth: 24,
    paddingHorizontal: 7,
    paddingVertical: 4
  },
  badgeText: {
    color: "#FFF7ED",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center"
  }
});
