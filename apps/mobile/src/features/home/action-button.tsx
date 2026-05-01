import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "primary" | "secondary";
};

export function ActionButton({
  label,
  onPress,
  disabled = false,
  tone = "primary"
}: ActionButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === "primary" ? styles.primary : styles.secondary,
        pressed ? styles.pressed : null,
        disabled ? styles.disabled : null
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  primary: {
    backgroundColor: "#F97316",
    borderWidth: 1,
    borderColor: "#FB923C"
  },
  secondary: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155"
  },
  pressed: {
    opacity: 0.85
  },
  disabled: {
    opacity: 0.45
  },
  label: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  }
});
