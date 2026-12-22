import React from "react";
import { StyleSheet, View } from "react-native";

import { COLORS, RADIUS } from "../../constants/theme";

interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  height?: number;
}

export function ProgressBar({
  progress,
  color = COLORS.primary,
  height = 8,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View style={[styles.track, { height }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: color,
            height,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.pill,
    overflow: "hidden",
  },
  fill: {
    borderRadius: RADIUS.pill,
  },
});
