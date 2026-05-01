import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "../home/action-button";

type ProfileEditorCardProps = {
  email: string;
  displayName: string;
  homeCity: string;
  shareOnlineStatus: boolean;
  weeklyMileageTarget: string;
  onChangeDisplayName: (value: string) => void;
  onChangeHomeCity: (value: string) => void;
  onToggleShareOnlineStatus: () => void;
  onChangeWeeklyMileageTarget: (value: string) => void;
  onSave: () => void;
  disabled?: boolean;
};

export function ProfileEditorCard(props: ProfileEditorCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{props.email}</Text>
      </View>
      <TextInput
        onChangeText={props.onChangeDisplayName}
        placeholder="Display name"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.displayName}
      />
      <TextInput
        onChangeText={props.onChangeHomeCity}
        placeholder="Home city"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.homeCity}
      />
      <TextInput
        keyboardType="number-pad"
        onChangeText={props.onChangeWeeklyMileageTarget}
        placeholder="Weekly mileage target"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={props.weeklyMileageTarget}
      />
      <View style={styles.preferenceCard}>
        <Text style={styles.preferenceTitle}>Online status</Text>
        <Text style={styles.preferenceBody}>
          Optional. When enabled, chat participants can see when you are active inside Victory Lap.
        </Text>
        <ActionButton
          disabled={props.disabled}
          label={props.shareOnlineStatus ? "Sharing online status" : "Online status hidden"}
          onPress={props.onToggleShareOnlineStatus}
          tone="secondary"
        />
      </View>
      <ActionButton disabled={props.disabled} label={props.disabled ? "Saving..." : "Save Profile"} onPress={props.onSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  row: {
    gap: 4
  },
  label: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  value: {
    color: "#E2E8F0",
    fontSize: 14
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
  preferenceCard: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 12
  },
  preferenceTitle: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700"
  },
  preferenceBody: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 18
  }
});
