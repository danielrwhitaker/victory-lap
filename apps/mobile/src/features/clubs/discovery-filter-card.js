import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
const skillBandOptions = ["all", "beginner", "intermediate", "advanced"];
const sortOptions = ["recommended", "name"];
export function DiscoveryFilterCard({ search, city, weeklyMileage, skillBand, sort, onChangeSearch, onChangeCity, onChangeWeeklyMileage, onChangeSkillBand, onChangeSort, onApply, onReset }) {
    return (_jsxs(View, { style: styles.card, children: [_jsx(Text, { style: styles.title, children: "Team Discovery" }), _jsx(TextInput, { autoCapitalize: "none", onChangeText: onChangeSearch, placeholder: "Search teams", placeholderTextColor: "#64748B", style: styles.input, value: search }), _jsx(TextInput, { onChangeText: onChangeCity, placeholder: "City", placeholderTextColor: "#64748B", style: styles.input, value: city }), _jsx(TextInput, { keyboardType: "numeric", onChangeText: onChangeWeeklyMileage, placeholder: "Weekly mileage", placeholderTextColor: "#64748B", style: styles.input, value: weeklyMileage }), _jsxs(View, { style: styles.optionGroup, children: [_jsx(Text, { style: styles.label, children: "Experience" }), _jsx(View, { style: styles.optionRow, children: skillBandOptions.map((option) => (_jsx(Pressable, { onPress: () => {
                                onChangeSkillBand(option);
                            }, style: [styles.chip, skillBand === option ? styles.chipActive : null], children: _jsx(Text, { style: [styles.chipLabel, skillBand === option ? styles.chipLabelActive : null], children: option }) }, option))) })] }), _jsxs(View, { style: styles.optionGroup, children: [_jsx(Text, { style: styles.label, children: "Sort" }), _jsx(View, { style: styles.optionRow, children: sortOptions.map((option) => (_jsx(Pressable, { onPress: () => {
                                onChangeSort(option);
                            }, style: [styles.chip, sort === option ? styles.chipActive : null], children: _jsx(Text, { style: [styles.chipLabel, sort === option ? styles.chipLabelActive : null], children: option }) }, option))) })] }), _jsxs(View, { style: styles.actions, children: [_jsx(Pressable, { onPress: onApply, style: [styles.button, styles.primaryButton], children: _jsx(Text, { style: styles.primaryButtonLabel, children: "Apply Filters" }) }), _jsx(Pressable, { onPress: onReset, style: [styles.button, styles.secondaryButton], children: _jsx(Text, { style: styles.secondaryButtonLabel, children: "Reset" }) })] })] }));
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
