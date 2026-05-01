import { jsx as _jsx } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text } from "react-native";
export function ActionButton({ label, onPress, disabled = false, tone = "primary" }) {
    return (_jsx(Pressable, { accessibilityRole: "button", disabled: disabled, onPress: onPress, style: ({ pressed }) => [
            styles.button,
            tone === "primary" ? styles.primary : styles.secondary,
            pressed ? styles.pressed : null,
            disabled ? styles.disabled : null
        ], children: _jsx(Text, { style: styles.label, children: label }) }));
}
const styles = StyleSheet.create({
    button: {
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14
    },
    primary: {
        backgroundColor: "#F97316"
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
        fontSize: 15,
        fontWeight: "700",
        textAlign: "center"
    }
});
