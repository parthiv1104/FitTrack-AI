import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

import { COLORS, RADIUS, SPACING } from "../../constants/theme";

interface CardProps {
  children: React.ReactNode;
  elevated?: boolean;
  style?: ViewStyle;
}

export function Card({ children, elevated = false, style }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated ? styles.elevated : styles.surface,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  surface: {
    backgroundColor: COLORS.surface,
  },
  elevated: {
    backgroundColor: COLORS.surfaceElevated,
  },
});
