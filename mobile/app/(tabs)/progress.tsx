import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Award, Camera, Ruler, TrendingUp } from "lucide-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BarTrendChart, LineTrendChart } from "../../components/charts/TrendCharts";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { analyticsApi } from "../../services/fitnessApi";

export default function ProgressTabScreen() {
  const router = useRouter();
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const summaryQuery = useQuery({
    queryKey: ["analytics-summary", days],
    queryFn: () => analyticsApi.getSummary(days),
  });

  const data = summaryQuery.data;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Progress</Text>
        <View style={styles.rangeRow}>
          {([7, 30, 90] as const).map((d) => (
            <Pressable
              key={d}
              onPress={() => setDays(d)}
              style={[styles.rangeChip, days === d && styles.rangeChipActive]}
            >
              <Text style={[styles.rangeText, days === d && styles.rangeTextActive]}>
                {d}D
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Body Transformation Quick Links */}
      <View style={styles.navRow}>
        <Pressable
          onPress={() => router.push("/body-measurements")}
          style={styles.navCard}
        >
          <Ruler color={COLORS.primary} size={20} />
          <Text style={styles.navTitle}>Body Metrics</Text>
          <Text style={styles.navSub}>Weight, waist, arms</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/progress-photos")}
          style={styles.navCard}
        >
          <Camera color={COLORS.primary} size={20} />
          <Text style={styles.navTitle}>Progress Photos</Text>
          <Text style={styles.navSub}>Private before/after</Text>
        </Pressable>
      </View>

      {/* Body Weight Progression */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWithIcon}>
            <TrendingUp color={COLORS.primary} size={18} />
            <Text style={styles.cardTitle}>Weight Progression</Text>
          </View>
          <Badge label={`${days} Days`} tone="neutral" />
        </View>
        <LineTrendChart
          data={(data?.weight_series ?? []).map((w) => ({
            label: w.date.slice(5),
            value: w.weight_kg,
          }))}
          unit="kg"
          color={COLORS.primary}
        />
      </Card>

      {/* Weekly Training Volume */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Weekly Training Volume</Text>
          <Badge label={`${data?.total_workouts ?? 0} sessions`} tone="lime" />
        </View>
        <BarTrendChart
          data={(data?.weekly_volume ?? []).map((w) => ({
            label: w.week.slice(5),
            value: w.volume_kg,
          }))}
          unit="kg"
          color={COLORS.success}
        />
      </Card>

      {/* Calorie Trend */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Daily Calorie Trend</Text>
          <Badge label="14 Days" tone="neutral" />
        </View>
        <BarTrendChart
          data={(data?.nutrition_series ?? []).map((n) => ({
            label: n.date.slice(5),
            value: n.calories,
          }))}
          unit="kcal"
          color={COLORS.warning}
        />
      </Card>

      {/* Personal Records */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWithIcon}>
            <Award color={COLORS.primary} size={18} />
            <Text style={styles.cardTitle}>Personal Records (Est. 1RM)</Text>
          </View>
        </View>
        {data?.personal_records?.length ? (
          data.personal_records.map((pr) => (
            <View key={pr.exercise_id} style={styles.prRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.prName}>{pr.exercise_name}</Text>
                <Text style={styles.prMeta}>
                  {pr.category.toUpperCase()} • {pr.achieved_at}
                </Text>
              </View>
              <View style={styles.prRight}>
                <Text style={styles.prWeight}>
                  {pr.max_weight_kg} kg × {pr.reps}
                </Text>
                <Text style={styles.pr1rm}>1RM ~{pr.estimated_1rm} kg</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            Complete workouts to automatically track your personal records.
          </Text>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 26,
    fontWeight: "800",
  },
  rangeRow: {
    flexDirection: "row",
    gap: 6,
  },
  rangeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rangeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rangeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  rangeTextActive: {
    color: COLORS.background,
  },
  navRow: {
    flexDirection: "row",
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  navCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 6,
  },
  navTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  navSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  titleWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  prRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  prName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  prMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  prRight: {
    alignItems: "flex-end",
  },
  prWeight: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  pr1rm: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});
