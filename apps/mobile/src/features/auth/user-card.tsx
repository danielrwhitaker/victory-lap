import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { UserProfile } from "@victorylap/domain";

type UserCardProps = {
  user: UserProfile;
  selected: boolean;
  onPress: () => void;
};

export function UserCard({ user, selected, onPress }: UserCardProps): React.JSX.Element {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, selected ? styles.selected : null, pressed ? styles.pressed : null]}>
      <Text style={styles.name}>{user.displayName}</Text>
      <Text style={styles.meta}>{user.email}</Text>
      <Text style={styles.meta}>{user.homeCity}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  selected: {
    borderColor: "#F97316",
    backgroundColor: "#1F2937"
  },
  pressed: {
    opacity: 0.9
  },
  name: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  meta: {
    color: "#CBD5E1",
    fontSize: 13
  }
});
