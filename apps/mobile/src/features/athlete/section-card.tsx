import React from "react";
import { StyleSheet, Text, View } from "react-native";

type SectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function SectionCard({ title, subtitle, children }: SectionCardProps): React.JSX.Element {
  const hasHeader = Boolean(title.trim() || subtitle);

  return (
    <View style={styles.card}>
      {hasHeader ? (
        <View style={styles.header}>
          {title.trim() ? <Text style={styles.title}>{title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderColor: "#243041",
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 16
  },
  header: {
    gap: 3
  },
  title: {
    color: "#F8FAFC",
    fontSize: 17,
    fontWeight: "800"
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18
  }
});
