import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { ExperienceLevel } from "@victorylap/domain";

type DiscoveryFilterCardProps = {
  search: string;
  city: string;
  weeklyMileage: string;
  skillBand: ExperienceLevel | "all";
  sort: "recommended" | "name";
  onChangeSearch: (value: string) => void;
  onChangeCity: (value: string) => void;
  onChangeWeeklyMileage: (value: string) => void;
  onChangeSkillBand: (value: ExperienceLevel | "all") => void;
  onChangeSort: (value: "recommended" | "name") => void;
  onApply: () => void;
  onReset: () => void;
};

const skillBandOptions: Array<ExperienceLevel | "all"> = ["all", "beginner", "intermediate", "advanced"];
const sortOptions: Array<"recommended" | "name"> = ["recommended", "name"];

export function DiscoveryFilterCard({
  search,
  city,
  weeklyMileage,
  skillBand,
  sort,
  onChangeSearch,
  onChangeCity,
  onChangeWeeklyMileage,
  onChangeSkillBand,
  onChangeSort,
  onApply,
  onReset
}: DiscoveryFilterCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Team Discovery</Text>
      <TextInput
        autoCapitalize="none"
        onChangeText={onChangeSearch}
        placeholder="Search teams"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={search}
      />
      <TextInput
        onChangeText={onChangeCity}
        placeholder="City"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={city}
      />
      <TextInput
        keyboardType="numeric"
        onChangeText={onChangeWeeklyMileage}
        placeholder="Weekly mileage"
        placeholderTextColor="#64748B"
        style={styles.input}
        value={weeklyMileage}
      />

      <View style={styles.optionGroup}>
        <Text style={styles.label}>Experience</Text>
        <View style={styles.optionRow}>
          {skillBandOptions.map((option) => (
            <Pressable
              key={option}
              onPress={() => {
                onChangeSkillBand(option);
              }}
              style={[styles.chip, skillBand === option ? styles.chipActive : null]}
            >
              <Text style={[styles.chipLabel, skillBand === option ? styles.chipLabelActive : null]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.optionGroup}>
        <Text style={styles.label}>Sort</Text>
        <View style={styles.optionRow}>
          {sortOptions.map((option) => (
            <Pressable
              key={option}
              onPress={() => {
                onChangeSort(option);
              }}
              style={[styles.chip, sort === option ? styles.chipActive : null]}
            >
              <Text style={[styles.chipLabel, sort === option ? styles.chipLabelActive : null]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={onApply} style={[styles.button, styles.primaryButton]}>
          <Text style={styles.primaryButtonLabel}>Apply Filters</Text>
        </Pressable>
        <Pressable onPress={onReset} style={[styles.button, styles.secondaryButton]}>
          <Text style={styles.secondaryButtonLabel}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 20,
    gap: 12,
    padding: 18
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700"
  },
  label: {
    color: "#CBD5E1",
    fontSize: 13,
    fontWeight: "600"
  },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 14,
    borderWidth: 1,
    color: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  optionGroup: {
    gap: 8
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  chipActive: {
    backgroundColor: "#7DD3FC",
    borderColor: "#7DD3FC"
  },
  chipLabel: {
    color: "#CBD5E1",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "capitalize"
  },
  chipLabelActive: {
    color: "#082F49"
  },
  actions: {
    flexDirection: "row",
    gap: 10
  },
  button: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  primaryButton: {
    backgroundColor: "#7DD3FC"
  },
  primaryButtonLabel: {
    color: "#082F49",
    fontSize: 14,
    fontWeight: "700"
  },
  secondaryButton: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderWidth: 1
  },
  secondaryButtonLabel: {
    color: "#CBD5E1",
    fontSize: 14,
    fontWeight: "700"
  }
});
