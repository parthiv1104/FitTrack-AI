import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, Play, Save, Trash2 } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { workoutsApi } from "../services/fitnessApi";
import { WorkoutExercisePayload } from "../types/fitness";

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = Number(id);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [exercises, setExercises] = useState<WorkoutExercisePayload[]>([]);
  const [editing, setEditing] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ["workout-session", sessionId],
    queryFn: () => workoutsApi.getSession(sessionId),
    enabled: Boolean(sessionId),
  });

  useEffect(() => {
    if (sessionQuery.data) {
      setTitle(sessionQuery.data.title);
      setExercises(sessionQuery.data.workout_exercises);
    }
  }, [sessionQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () =>
      workoutsApi.updateSession(sessionId, {
        title: title.trim() || "Workout Session",
        workout_exercises: exercises.map((ex, i) => ({
          exercise_id: ex.exercise_detail?.id ?? ex.exercise_id,
          order: i,
          notes: ex.notes,
          sets: ex.sets,
        })),
      }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["workout-session", sessionId] });
      queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      Alert.alert("Updated", "Past workout changes saved.");
    },
    onError: () => Alert.alert("Error", "Could not update workout."),
  });

  const deleteMutation = useMutation({
    mutationFn: () => workoutsApi.deleteSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      router.back();
    },
  });

  const updateSet = (exIdx: number, setIdx: number, field: "weight_kg" | "reps", val: string) => {
    const num = Number(val.replace(/[^0-9.]/g, "")) || 0;
    setExercises((prev) =>
      prev.map((ex, ei) =>
        ei !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, si) =>
                si !== setIdx ? s : { ...s, [field]: num }
              ),
            }
      )
    );
  };

  if (sessionQuery.isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const session = sessionQuery.data;
  if (!session) {
    return (
      <ScreenContainer>
        <Card>
          <Text style={styles.empty}>Workout not found.</Text>
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Card elevated style={styles.topCard}>
        {editing ? (
          <TextInput
            style={styles.titleInput}
            value={title}
            onChangeText={setTitle}
          />
        ) : (
          <Text style={styles.title}>{session.title}</Text>
        )}
        <Text style={styles.meta}>
          {session.started_at.slice(0, 10)} • {session.total_sets} sets •{" "}
          {Number(session.total_volume_kg).toLocaleString()} kg volume •{" "}
          {Math.round(session.duration_seconds / 60)} min
        </Text>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/active-workout",
                params: { repeatSessionId: String(session.id) },
              })
            }
            style={styles.repeatBtn}
          >
            <Play color={COLORS.background} size={15} />
            <Text style={styles.repeatText}>Repeat & Edit Today</Text>
          </Pressable>

          <Pressable
            onPress={() => (editing ? updateMutation.mutate() : setEditing(true))}
            style={styles.editBtn}
          >
            {editing ? <Save color={COLORS.primary} size={15} /> : null}
            <Text style={styles.editText}>
              {editing ? (updateMutation.isPending ? "Saving..." : "Save") : "Edit Past"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              Alert.alert("Delete Workout", "Delete this workout from history?", [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate() },
              ])
            }
            style={styles.delBtn}
          >
            <Trash2 color={COLORS.danger} size={16} />
          </Pressable>
        </View>
      </Card>

      {exercises.map((ex, exIdx) => (
        <Card key={exIdx} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.exName}>
              {ex.exercise_detail?.name || `Exercise #${ex.exercise_id}`}
            </Text>
            {ex.exercise_detail?.category ? (
              <Badge label={ex.exercise_detail.category} tone="lime" />
            ) : null}
          </View>

          {ex.sets.map((s, sIdx) => (
            <View key={sIdx} style={styles.setRow}>
              <Text style={styles.setNum}>Set {s.set_number}</Text>
              {editing ? (
                <View style={styles.editSetInputs}>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={String(s.weight_kg)}
                    onChangeText={(t) => updateSet(exIdx, sIdx, "weight_kg", t)}
                  />
                  <Text style={styles.xLabel}>kg ×</Text>
                  <TextInput
                    style={styles.numInput}
                    keyboardType="numeric"
                    value={String(s.reps)}
                    onChangeText={(t) => updateSet(exIdx, sIdx, "reps", t)}
                  />
                  <Text style={styles.xLabel}>reps</Text>
                </View>
              ) : (
                <View style={styles.setDisplay}>
                  <Text style={styles.setText}>
                    {s.weight_kg} kg × {s.reps} reps
                  </Text>
                  {s.is_completed ? <Check color={COLORS.success} size={15} /> : null}
                </View>
              )}
            </View>
          ))}

          {ex.notes ? <Text style={styles.notes}>Notes: {ex.notes}</Text> : null}
        </Card>
      ))}

      {editing ? (
        <Button
          title="Cancel Editing"
          variant="ghost"
          onPress={() => {
            setEditing(false);
            if (sessionQuery.data) {
              setTitle(sessionQuery.data.title);
              setExercises(sessionQuery.data.workout_exercises);
            }
          }}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  empty: { color: COLORS.textSecondary, fontSize: 14 },
  topCard: { marginBottom: SPACING.lg },
  title: { color: COLORS.textPrimary, fontSize: 20, fontWeight: "800" },
  titleInput: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: "800",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  meta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4, marginBottom: SPACING.md },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  repeatBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  repeatText: { color: COLORS.background, fontSize: 13, fontWeight: "800" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  editText: { color: COLORS.primary, fontSize: 13, fontWeight: "700" },
  delBtn: {
    padding: 10,
    backgroundColor: COLORS.dangerMuted,
    borderRadius: RADIUS.md,
  },
  card: { marginBottom: SPACING.md },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  exName: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "700", flex: 1 },
  setRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  setNum: { color: COLORS.textSecondary, fontSize: 13, fontWeight: "600" },
  setDisplay: { flexDirection: "row", alignItems: "center", gap: 8 },
  setText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700" },
  editSetInputs: { flexDirection: "row", alignItems: "center", gap: 6 },
  numInput: {
    width: 54,
    height: 34,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    color: COLORS.textPrimary,
    textAlign: "center",
    fontWeight: "700",
  },
  xLabel: { color: COLORS.textSecondary, fontSize: 12 },
  notes: { color: COLORS.textSecondary, fontSize: 12, marginTop: 8, fontStyle: "italic" },
});
