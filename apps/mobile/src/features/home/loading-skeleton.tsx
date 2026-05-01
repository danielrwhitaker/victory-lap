import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

type LoadingSkeletonProps = {
  height?: number;
  width?: number | `${number}%`;
  style?: StyleProp<ViewStyle>;
};

export function LoadingSkeleton({
  height = 12,
  width = "100%",
  style
}: LoadingSkeletonProps): React.JSX.Element {
  return <View style={[styles.block, { height, width }, style]} />;
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: "#1E293B",
    borderRadius: 999
  }
});
