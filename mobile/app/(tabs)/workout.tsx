import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { BookOpen, Calendar, History, Plus, Trash2, Zap } from "lucide-react-native";
import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { exercisesApi, workoutsApi } from "../../services/fitnessApi";
import { WorkoutPlan } from "../../types/fitness";

export default function WorkoutTabScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [planName, setPlanName] = useState("");
  const [splitType, setSplitType] = useState<WorkoutPlan["split_type"]>("ppl");

  const plansQuery = useQuery({
    queryKey: ["workout-plans"],
    queryFn: workoutsApi.listPlans,
  });

  const sessionsQuery = useQuery({
    queryKey: ["workout-sessions"],
    queryFn: workoutsApi.listSessions,
  });

  const exercisesQuery = useQuery({
    queryKey: ["exercises"],
    queryFn: () => exercisesApi.list(),
  });

  const createPlanMutation = useMutation({
    mutationFn: async () => {
      const sampleEx = exercisesQuery.data?.slice(0, 3) ?? [];
      return workoutsApi.createPlan({
        name: planName.trim() || "Push / Pull / Legs",
        split_type: splitType,
        schedules: [
          {
            day_of_week: 0,
            title: splitType === "ppl" ? "Push Day" : "Day 1",
            planned_exercises: sampleEx.map((ex, i) => ({
              exercise_id: ex.id,
              order: i,
              target_sets: 3,
              target_reps: "8-12",
              rest_seconds: 90,
            })),
          },
        ],
      });
    },
    onSuccess: () => {
      setPlanName("");
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ["workout-plans"] });
    },
    onError: () => Alert.alert("Error", "Could not create workout plan."),
  });

  const deletePlanMutation = useMutation({
    mutationFn: workoutsApi.deletePlan,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workout-plans"] }),
  });

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Workouts</Text>
        <Badge label="Offline Ready" tone="lime" />
      </View>

      <Button
        title="Start Empty / Quick Workout"
        onPress={() => router.push("/active-workout")}
        style={styles.startBtn}
      />

      {/* Quick Navigation Row */}
      <View style={styles.navRow}>
        <Pressable
          onPress={() => router.push("/exercise-library")}
          style={styles.navCard}
        >
          <BookOpen color={COLORS.primary} size={20} />
          <Text style={styles.navCardTitle}>Exercise Library</Text>
          <Text style={styles.navCardSub}>
            {exercisesQuery.data?.length ?? 19}+ exercises
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/workout-history")}
          style={styles.navCard}
        >
          <History color={COLORS.primary} size={20} />
          <Text style={styles.navCardTitle}>Workout History</Text>
          <Text style={styles.navCardSub}>Cloud & SQLite logs</Text>
        </Pressable>
      </View>

      {/* Recent Sessions (1-Tap Repeat & Edit) */}
      {(sessionsQuery.data?.results?.length ?? 0) > 0 ? (
        <View style={{ marginBottom: SPACING.xl }}>
          <View style={styles.sectionHeader}>
            <View style={styles.titleWithIcon}>
              <History color={COLORS.primary} size={18} />
              <Text style={styles.sectionTitle}>Recent Workouts (Tap to Repeat)</Text>
            </View>
          </View>
          {(sessionsQuery.data?.results ?? []).slice(0, 3).map((sess) => (
            <Card key={sess.id} style={styles.card}>
              <View style={styles.schedRow}>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() =>
                    router.push({ pathname: "/workout-detail", params: { id: String(sess.id) } })
                  }
                >
                  <Text style={styles.schedTitle}>{sess.title}</Text>
                  <Text style={styles.schedSub}>
                    {sess.started_at.slice(0, 10)} • {sess.total_sets} sets •{" "}
                    {Number(sess.total_volume_kg).toLocaleString()} kg
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/active-workout",
                      params: { repeatSessionId: String(sess.id) },
                    })
                  }
                  style={styles.startMiniBtn}
                >
                  <Zap color={COLORS.background} size={14} />
                  <Text style={styles.startMiniText}>Repeat</Text>
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {/* Workout Plans */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleWithIcon}>
          <Calendar color={COLORS.primary} size={18} />
          <Text style={styles.sectionTitle}>My Workout Plans</Text>
        </View>
        <Pressable onPress={() => setShowCreate((v) => !v)} style={styles.addChip}>
          <Plus color={COLORS.background} size={14} />
          <Text style={styles.addChipText}>New Plan</Text>
        </Pressable>
      </View>

      {showCreate ? (
        <Card style={styles.card}>
          <Input
            label="Plan Name"
            placeholder="e.g., 6-Day Push Pull Legs"
            value={planName}
            onChangeText={setPlanName}
          />
          <View style={styles.splitRow}>
            {(["ppl", "upper_lower", "full_body", "custom"] as const).map((st) => (
              <Pressable
                key={st}
                onPress={() => setSplitType(st)}
                style={[styles.splitChip, splitType === st && styles.splitChipActive]}
              >
                <Text
                  style={[
                    styles.splitChipText,
                    splitType === st && styles.splitChipTextActive,
                  ]}
                >
                  {st.replace("_", " ").toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
          <Button
            title="Save Plan"
            onPress={() => createPlanMutation.mutate()}
            loading={createPlanMutation.isPending}
          />
        </Card>
      ) : null}

      {plansQuery.data?.length ? (
        plansQuery.data.map((plan) => (
          <Card key={plan.id} style={styles.card}>
            <View style={styles.planTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planMeta}>
                  {plan.split_type.replace("_", " ").toUpperCase()} • {plan.schedules.length} day(s)
                </Text>
              </View>
              <Pressable onPress={() => deletePlanMutation.mutate(plan.id)}>
                <Trash2 color={COLORS.textMuted} size={18} />
              </Pressable>
            </View>
            {plan.schedules.map((sched, i) => (
              <View key={i} style={styles.schedRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.schedTitle}>
                    {sched.day_label}: {sched.title}
                  </Text>
                  <Text style={styles.schedSub}>
                    {sched.planned_exercises.length} exercises
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/active-workout",
                      params: { title: sched.title },
                    })
                  }
                  style={styles.startMiniBtn}
                >
                  <Zap color={COLORS.background} size={14} />
                  <Text style={styles.startMiniText}>Start</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.emptyText}>
            No custom plans yet. Tap &quot;New Plan&quot; to create a Push/Pull/Legs or Upper/Lower split, or start a quick workout above.
          </Text>
        </Card>
      )}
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
  startBtn: {
    marginBottom: SPACING.lg,
  },
  navRow: {
    flexDirection: "row",
    gap: SPACING.md,
    marginBottom: SPACING.xl,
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
  navCardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  navCardSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  sectionHeader: {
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
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  addChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  addChipText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: "700",
  },
  card: {
    marginBottom: SPACING.md,
  },
  splitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: SPACING.md,
  },
  splitChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  splitChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  splitChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  splitChipTextActive: {
    color: COLORS.primary,
  },
  planTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  planName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  planMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  schedRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
  },
  schedTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  schedSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  startMiniBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  startMiniText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: "800",
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
