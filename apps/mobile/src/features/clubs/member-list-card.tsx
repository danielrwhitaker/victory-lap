import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ClubMemberSummary } from "@victorylap/domain";

type MemberListCardProps = {
  members: ClubMemberSummary[];
  ownerUserId?: string | null;
  activeUserId?: string | null;
  onOpenMember?: (userId: string) => void;
  onTransferOwnership?: (userId: string) => void;
  onRemoveMember?: (userId: string) => void;
};

export function MemberListCard({
  members,
  ownerUserId,
  activeUserId,
  onOpenMember,
  onTransferOwnership,
  onRemoveMember
}: MemberListCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Team Roster</Text>
      {members.length > 0 ? (
        members.map((member) => (
          <View key={member.userId} style={styles.row}>
            {onOpenMember ? (
              <Pressable accessibilityRole="button" onPress={() => onOpenMember(member.userId)} style={styles.rowMain}>
                <Text style={styles.name}>{member.displayName}</Text>
                <Text style={styles.meta}>
                  {member.homeCity} | {member.role}
                </Text>
                <Text style={styles.openLabel}>Open</Text>
              </Pressable>
            ) : (
              <View style={styles.rowMain}>
                <Text style={styles.name}>{member.displayName}</Text>
                <Text style={styles.meta}>
                  {member.homeCity} | {member.role}
                </Text>
              </View>
            )}
            {activeUserId === ownerUserId && member.userId !== ownerUserId ? (
              <View style={styles.actions}>
                {onTransferOwnership ? (
                  <Text style={styles.action} onPress={() => onTransferOwnership(member.userId)}>
                    Make Owner
                  </Text>
                ) : null}
                {onRemoveMember ? (
                  <Text style={styles.action} onPress={() => onRemoveMember(member.userId)}>
                    Remove
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ))
      ) : (
        <Text style={styles.empty}>No athletes loaded.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  row: {
    gap: 8
  },
  rowMain: {
    gap: 2
  },
  name: {
    color: "#E2E8F0",
    fontSize: 14,
    fontWeight: "700"
  },
  meta: {
    color: "#94A3B8",
    fontSize: 13
  },
  openLabel: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700"
  },
  actions: {
    flexDirection: "row",
    gap: 14
  },
  action: {
    color: "#F97316",
    fontSize: 13,
    fontWeight: "700"
  },
  empty: {
    color: "#94A3B8",
    fontSize: 14
  }
});
