import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";

import { COLORS, RADIUS } from "../../constants/theme";

interface BadgeProps {
  label: string;
  tone?: "lime" | "success" | "warning" | "neutral";
  style?: ViewStyle;
}

export function Badge({ label, tone = "neutral", style }: BadgeProps) {
  return (
    <View
      style={[
        styles.badge,
        tone === "lime" && styles.limeBg,
        tone === "success" && styles.successBg,
        tone === "warning" && styles.warningBg,
        tone === "neutral" && styles.neutralBg,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          tone === "lime" && styles.limeText,
          tone === "success" && styles.successText,
          tone === "warning" && styles.warningText,
          tone === "neutral" && styles.neutralText,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: "flex-start",
  },
  limeBg: { backgroundColor: COLORS.primaryMuted },
  successBg: { backgroundColor: COLORS.successMuted },
  warningBg: { backgroundColor: COLORS.warningMuted },
  neutralBg: { backgroundColor: COLORS.surfaceElevated },
  text: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  limeText: { color: COLORS.primary },
  successText: { color: COLORS.success },
  warningText: { color: COLORS.warning },
  neutralText: { color: COLORS.textSecondary },
});
