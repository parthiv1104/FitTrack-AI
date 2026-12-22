import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { analyticsApi } from "../services/fitnessApi";

export default function ProgressPhotosScreen() {
  const [pose, setPose] = useState<"all" | "front" | "side" | "back">("all");

  const photosQuery = useQuery({
    queryKey: ["progress-photos"],
    queryFn: analyticsApi.listProgressPhotos,
  });

  const filtered = (photosQuery.data ?? []).filter(
    (p) => pose === "all" || p.pose === pose
  );

  return (
    <ScreenContainer>
      <View style={styles.filterRow}>
        {(["all", "front", "side", "back"] as const).map((p) => (
          <Pressable
            key={p}
            onPress={() => setPose(p)}
            style={[styles.chip, pose === p && styles.chipActive]}
          >
            <Text style={[styles.chipText, pose === p && styles.chipTextActive]}>
              {p.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card>
          <Text style={styles.title}>Private Transformation Timeline</Text>
          <Text style={styles.body}>
            Your progress photos are strictly private to your authenticated account. Upload photos via the `/api/v1/analytics/progress-photos/` endpoint or connect `expo-image-picker` in your development build.
          </Text>
        </Card>
      ) : (
        filtered.map((photo) => (
          <Card key={photo.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Badge label={photo.pose} tone="lime" />
              <Text style={styles.date}>{photo.taken_at}</Text>
            </View>
            <Image source={{ uri: photo.image }} style={styles.image} resizeMode="cover" />
            {photo.weight_kg ? (
              <Text style={styles.meta}>{photo.weight_kg} kg</Text>
            ) : null}
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: "row", gap: 8, marginBottom: SPACING.lg },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
  chipTextActive: { color: COLORS.background },
  card: { marginBottom: SPACING.md },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  date: { color: COLORS.textSecondary, fontSize: 12 },
  image: { width: "100%", height: 260, borderRadius: RADIUS.md },
  meta: { color: COLORS.primary, fontSize: 13, fontWeight: "700", marginTop: 8 },
  title: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 6 },
  body: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
});
