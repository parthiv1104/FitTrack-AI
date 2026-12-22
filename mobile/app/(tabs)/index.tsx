import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import {
  Activity,
  Bot,
  Droplets,
  Flame,
  Plus,
  RefreshCw,
  Settings,
  User as UserIcon,
  Zap,
} from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { authApi } from "../../services/api";
import { analyticsApi, nutritionApi, workoutsApi } from "../../services/fitnessApi";
import { offlineWorkoutDb } from "../../services/offlineDb";
import { useAuthStore } from "../../store/authStore";

export default function HomeDashboardScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const profile = user?.profile;

  const healthQuery = useQuery({
    queryKey: ["backend-health"],
    queryFn: authApi.healthCheck,
    retry: 1,
  });

  const nutritionQuery = useQuery({
    queryKey: ["nutrition-dashboard"],
    queryFn: () => nutritionApi.getDashboard(),
  });

  const sessionsQuery = useQuery({
    queryKey: ["workout-sessions"],
    queryFn: workoutsApi.listSessions,
  });

  const analyticsQuery = useQuery({
    queryKey: ["analytics-summary", 30],
    queryFn: () => analyticsApi.getSummary(30),
  });

  const pendingSyncQuery = useQuery({
    queryKey: ["pending-offline-sync"],
    queryFn: offlineWorkoutDb.getPendingCount,
  });

  const syncMutation = useMutation({
    mutationFn: offlineWorkoutDb.syncPending,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending-offline-sync"] });
      queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
    },
  });

  const targets = nutritionQuery.data?.targets ?? {
    calories: profile?.daily_calorie_target ?? 2200,
    protein_g: profile?.daily_protein_g ?? 140,
    carbs_g: profile?.daily_carbs_g ?? 240,
    fat_g: profile?.daily_fat_g ?? 70,
    water_ml: profile?.daily_water_ml ?? 3000,
  };
  const consumed = nutritionQuery.data?.consumed ?? {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    water_ml: 0,
  };
  const remaining = nutritionQuery.data?.remaining ?? {
    calories: targets.calories,
    protein_g: targets.protein_g,
    carbs_g: targets.carbs_g,
    fat_g: targets.fat_g,
    water_ml: targets.water_ml,
  };

  const firstName = user?.full_name?.split(" ")[0] || "Athlete";
  const latestSession = sessionsQuery.data?.results?.[0];
  const pendingCount = pendingSyncQuery.data ?? 0;

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome, {firstName}</Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: healthQuery.isSuccess ? COLORS.success : COLORS.warning },
              ]}
            />
            <Text style={styles.statusText}>
              {healthQuery.isSuccess ? "Cloud Synced" : "Offline Mode Ready"}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push("/settings")}
            style={styles.iconButton}
            accessibilityLabel="Settings"
          >
            <Settings color={COLORS.textPrimary} size={18} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/profile")}
            style={styles.iconButton}
            accessibilityLabel="Profile"
          >
            <UserIcon color={COLORS.textPrimary} size={18} />
          </Pressable>
        </View>
      </View>

      {/* Pending Offline Sync Banner */}
      {pendingCount > 0 ? (
        <Card elevated style={styles.syncCard}>
          <View style={styles.rowBetween}>
            <View style={styles.titleWithIcon}>
              <RefreshCw color={COLORS.warning} size={18} />
              <Text style={styles.cardTitle}>
                {pendingCount} offline workout{pendingCount > 1 ? "s" : ""} pending
              </Text>
            </View>
            <Pressable
              onPress={() => syncMutation.mutate()}
              style={styles.syncBtn}
            >
              <Text style={styles.syncBtnText}>
                {syncMutation.isPending ? "Syncing..." : "Sync Now"}
              </Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Pressable
          onPress={() => router.push("/active-workout")}
          style={[styles.quickTile, styles.quickTilePrimary]}
        >
          <Zap color={COLORS.background} size={20} />
          <Text style={styles.quickTilePrimaryText}>Start Workout</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/food-search")}
          style={styles.quickTile}
        >
          <Plus color={COLORS.primary} size={20} />
          <Text style={styles.quickTileText}>Log Food</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/(tabs)/ai-coach")}
          style={styles.quickTile}
        >
          <Bot color={COLORS.primary} size={20} />
          <Text style={styles.quickTileText}>AI Coach</Text>
        </Pressable>
      </View>

      {/* Live Daily Nutrition Summary */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWithIcon}>
            <Flame color={COLORS.primary} size={18} />
            <Text style={styles.cardTitle}>Today&apos;s Nutrition</Text>
          </View>
          <Badge
            label={(profile?.dietary_preference || "vegetarian").replace("_", "-")}
            tone="lime"
          />
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{Math.round(consumed.calories)}</Text>
            <Text style={styles.kpiLabel}>of {targets.calories} kcal</Text>
            <Text style={styles.kpiSub}>{Math.round(remaining.calories)} left</Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiValue, { color: COLORS.primary }]}>
              {Math.round(consumed.protein_g)}g
            </Text>
            <Text style={styles.kpiLabel}>of {targets.protein_g}g protein</Text>
            <Text style={styles.kpiSub}>{Math.round(remaining.protein_g)}g left</Text>
          </View>
        </View>

        <View style={styles.macroGrid}>
          <View style={styles.macroMini}>
            <Text style={styles.macroMiniLabel}>Protein</Text>
            <Text style={styles.macroMiniValue}>
              {Math.round(consumed.protein_g)}/{targets.protein_g}g
            </Text>
            <ProgressBar
              progress={consumed.protein_g / Math.max(1, targets.protein_g)}
              color={COLORS.success}
              height={6}
            />
          </View>
          <View style={styles.macroMini}>
            <Text style={styles.macroMiniLabel}>Carbs</Text>
            <Text style={styles.macroMiniValue}>
              {Math.round(consumed.carbs_g)}/{targets.carbs_g}g
            </Text>
            <ProgressBar
              progress={consumed.carbs_g / Math.max(1, targets.carbs_g)}
              color={COLORS.warning}
              height={6}
            />
          </View>
          <View style={styles.macroMini}>
            <Text style={styles.macroMiniLabel}>Fat</Text>
            <Text style={styles.macroMiniValue}>
              {Math.round(consumed.fat_g)}/{targets.fat_g}g
            </Text>
            <ProgressBar
              progress={consumed.fat_g / Math.max(1, targets.fat_g)}
              color="#38BDF8"
              height={6}
            />
          </View>
        </View>

        <View style={styles.waterRow}>
          <View style={styles.titleWithIcon}>
            <Droplets color="#38BDF8" size={16} />
            <Text style={styles.waterText}>
              Water: {(consumed.water_ml / 1000).toFixed(1)}L /{" "}
              {(targets.water_ml / 1000).toFixed(1)}L
            </Text>
          </View>
          <Pressable onPress={() => router.push("/(tabs)/nutrition")}>
            <Text style={styles.linkText}>Open Nutrition →</Text>
          </Pressable>
        </View>
      </Card>

      {/* Training Overview */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWithIcon}>
            <Activity color={COLORS.primary} size={18} />
            <Text style={styles.cardTitle}>30-Day Training</Text>
          </View>
          <Text style={styles.linkText} onPress={() => router.push("/workout-history")}>
            History →
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{analyticsQuery.data?.total_workouts ?? 0}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>
              {analyticsQuery.data?.personal_records?.length ?? 0}
            </Text>
            <Text style={styles.statLabel}>Tracked PRs</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{profile?.training_frequency ?? 3}x</Text>
            <Text style={styles.statLabel}>Weekly Goal</Text>
          </View>
        </View>

        {latestSession ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/workout-detail",
                params: { id: String(latestSession.id) },
              })
            }
            style={styles.lastSessionBox}
          >
            <Text style={styles.lastSessionLabel}>LAST SESSION (TAP TO VIEW / REPEAT)</Text>
            <Text style={styles.lastSessionTitle}>{latestSession.title}</Text>
            <Text style={styles.lastSessionMeta}>
              {latestSession.total_sets} sets • {Number(latestSession.total_volume_kg).toLocaleString()} kg volume
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.emptySessionText}>
            No workouts logged yet. Tap Start Workout above to log your first session!
          </Text>
        )}

        <Button
          title="Open Workout Hub"
          variant="secondary"
          onPress={() => router.push("/(tabs)/workout")}
        />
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
  greeting: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "800",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  headerActions: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  syncCard: {
    marginBottom: SPACING.md,
    borderColor: COLORS.warning,
  },
  syncBtn: {
    backgroundColor: COLORS.warning,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  syncBtnText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: "700",
  },
  quickActions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  quickTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  quickTilePrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickTilePrimaryText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: "800",
  },
  quickTileText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "700",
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
  kpiRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  kpiBox: {
    flex: 1,
    alignItems: "center",
  },
  kpiDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
  },
  kpiValue: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: "800",
  },
  kpiLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  kpiSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  macroGrid: {
    flexDirection: "row",
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  macroMini: {
    flex: 1,
    gap: 4,
  },
  macroMiniLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  macroMiniValue: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  waterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  waterText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: "center",
  },
  statNum: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: "800",
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  lastSessionBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  lastSessionLabel: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  lastSessionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  lastSessionMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  emptySessionText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: SPACING.md,
    lineHeight: 19,
  },
});
