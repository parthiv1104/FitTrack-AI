import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, Clock, Plus, Timer, Trash2 } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { exercisesApi, workoutsApi } from "../services/fitnessApi";
import { offlineWorkoutDb } from "../services/offlineDb";
import { Exercise, ExerciseSetPayload } from "../types/fitness";

interface ActiveExerciseBlock {
  exercise: Exercise;
  notes: string;
  previousSummary: string | null;
  sets: ExerciseSetPayload[];
}

function generateUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ title?: string; repeatSessionId?: string }>();

  const [title, setTitle] = useState(params.title || "Strength Session");
  const [startedAt] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restSec, setRestSec] = useState(0);
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadedRepeat, setLoadedRepeat] = useState(false);

  const repeatId = params.repeatSessionId ? Number(params.repeatSessionId) : null;
  const repeatQuery = useQuery({
    queryKey: ["workout-session", repeatId],
    queryFn: () => workoutsApi.getSession(repeatId!),
    enabled: Boolean(repeatId),
  });

  useEffect(() => {
    if (repeatQuery.data && !loadedRepeat) {
      setLoadedRepeat(true);
      setTitle(repeatQuery.data.title);
      setBlocks(
        repeatQuery.data.workout_exercises
          .filter((we) => Boolean(we.exercise_detail))
          .map((we) => ({
            exercise: we.exercise_detail!,
            notes: we.notes || "",
            previousSummary: we.sets.length
              ? we.sets.map((s) => `${s.weight_kg}kg×${s.reps}`).join(", ")
              : null,
            sets: we.sets.map((s, idx) => ({
              set_number: idx + 1,
              weight_kg: Number(s.weight_kg),
              reps: s.reps,
              duration_seconds: s.duration_seconds,
              is_completed: false,
            })),
          }))
      );
    }
  }, [repeatQuery.data, loadedRepeat]);

  const exercisesQuery = useQuery({
    queryKey: ["exercises", searchQ],
    queryFn: () => exercisesApi.list({ q: searchQ || undefined }),
  });

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
      setRestSec((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const totals = useMemo(() => {
    let sets = 0;
    let volume = 0;
    for (const b of blocks) {
      for (const s of b.sets) {
        if (s.is_completed) {
          sets += 1;
          volume += (s.weight_kg || 0) * (s.reps || 0);
        }
      }
    }
    return { sets, volume: Math.round(volume) };
  }, [blocks]);

  const addExercise = async (exercise: Exercise) => {
    setShowPicker(false);
    let previousSummary: string | null = null;
    try {
      const prev = await exercisesApi.previousPerformance(exercise.id);
      if (prev.previous_session?.sets?.length) {
        previousSummary = prev.previous_session.sets
          .map((s) => `${s.weight_kg}kg×${s.reps}`)
          .join(", ");
      }
    } catch {
      // Offline fallback: proceed without previous summary
    }

    setBlocks((prev) => [
      ...prev,
      {
        exercise,
        notes: "",
        previousSummary,
        sets: [
          { set_number: 1, weight_kg: 20, reps: 10, duration_seconds: 0, is_completed: false },
          { set_number: 2, weight_kg: 20, reps: 10, duration_seconds: 0, is_completed: false },
        ],
      },
    ]);
  };

  const updateSet = (
    blockIdx: number,
    setIdx: number,
    patch: Partial<ExerciseSetPayload>
  ) => {
    setBlocks((prev) =>
      prev.map((b, bi) =>
        bi !== blockIdx
          ? b
          : {
              ...b,
              sets: b.sets.map((s, si) => (si !== setIdx ? s : { ...s, ...patch })),
            }
      )
    );
  };

  const addSet = (blockIdx: number) => {
    setBlocks((prev) =>
      prev.map((b, bi) => {
        if (bi !== blockIdx) return b;
        const last = b.sets[b.sets.length - 1];
        return {
          ...b,
          sets: [
            ...b.sets,
            {
              set_number: b.sets.length + 1,
              weight_kg: last?.weight_kg ?? 20,
              reps: last?.reps ?? 10,
              duration_seconds: last?.duration_seconds ?? 0,
              is_completed: false,
            },
          ],
        };
      })
    );
  };

  const removeSet = (blockIdx: number, setIdx: number) => {
    setBlocks((prev) =>
      prev.map((b, bi) =>
        bi !== blockIdx
          ? b
          : {
              ...b,
              sets: b.sets
                .filter((_, si) => si !== setIdx)
                .map((s, i) => ({ ...s, set_number: i + 1 })),
            }
      )
    );
  };

  const finishWorkout = async () => {
    if (blocks.length === 0) {
      Alert.alert("Add Exercises", "Add at least one exercise before finishing.");
      return;
    }

    setSaving(true);
    const clientUuid = generateUuid();
    const completedAt = new Date().toISOString();
    const workoutExercises = blocks.map((b, i) => ({
      exercise_id: b.exercise.id,
      order: i,
      notes: b.notes,
      sets: b.sets,
    }));

    // Always save locally in Expo SQLite first for gym offline reliability
    await offlineWorkoutDb.saveWorkout({
      client_uuid: clientUuid,
      title: title.trim() || "Strength Session",
      started_at: startedAt,
      completed_at: completedAt,
      duration_seconds: elapsedSec,
      notes: "",
      workout_exercises: workoutExercises,
    });

    try {
      await workoutsApi.syncSession({
        client_uuid: clientUuid,
        title: title.trim() || "Strength Session",
        status: "completed",
        started_at: startedAt,
        completed_at: completedAt,
        duration_seconds: elapsedSec,
        workout_exercises: workoutExercises,
      });
      await offlineWorkoutDb.syncPending();
      Alert.alert("Workout Saved", "Logged locally and synced to cloud!");
    } catch {
      Alert.alert(
        "Saved Offline",
        "No internet connection. Your workout is safely saved in SQLite and will sync later."
      );
    } finally {
      setSaving(false);
      queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      queryClient.invalidateQueries({ queryKey: ["pending-offline-sync"] });
      router.back();
    }
  };

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  return (
    <ScreenContainer>
      {/* Top Stats & Rest Timer */}
      <Card elevated style={styles.topCard}>
        <TextInput
          style={styles.titleInput}
          value={title}
          onChangeText={setTitle}
          placeholder="Workout Title"
          placeholderTextColor={COLORS.textMuted}
        />
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Clock color={COLORS.primary} size={15} />
            <Text style={styles.statText}>
              {mins}:{secs.toString().padStart(2, "0")}
            </Text>
          </View>
          <Text style={styles.statText}>{totals.sets} sets</Text>
          <Text style={styles.statText}>{totals.volume} kg vol</Text>
        </View>

        <View style={styles.restRow}>
          <View style={styles.statItem}>
            <Timer color={restSec > 0 ? COLORS.warning : COLORS.textSecondary} size={15} />
            <Text style={styles.restText}>
              {restSec > 0 ? `Rest: ${restSec}s` : "Rest Timer"}
            </Text>
          </View>
          <View style={styles.restBtns}>
            {[60, 90, 120].map((sec) => (
              <Pressable
                key={sec}
                onPress={() => setRestSec(sec)}
                style={styles.restChip}
              >
                <Text style={styles.restChipText}>{sec}s</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Card>

      {/* Exercise Blocks */}
      {blocks.map((block, bIdx) => (
        <Card key={`${block.exercise.id}-${bIdx}`} style={styles.blockCard}>
          <View style={styles.blockHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exName}>{block.exercise.name}</Text>
              {block.previousSummary ? (
                <Text style={styles.prevPerf}>Last: {block.previousSummary}</Text>
              ) : (
                <Text style={styles.prevNone}>First logged session</Text>
              )}
            </View>
            <Badge label={block.exercise.exercise_type} tone="neutral" />
          </View>

          <View style={styles.setHeaderRow}>
            <Text style={[styles.colHeader, { width: 34 }]}>SET</Text>
            <Text style={[styles.colHeader, { flex: 1 }]}>KG</Text>
            <Text style={[styles.colHeader, { flex: 1 }]}>
              {block.exercise.exercise_type === "timed" ? "SEC" : "REPS"}
            </Text>
            <Text style={[styles.colHeader, { width: 68, textAlign: "right" }]}>DONE</Text>
          </View>

          {block.sets.map((s, sIdx) => (
            <View
              key={sIdx}
              style={[styles.setRow, s.is_completed && styles.setRowDone]}
            >
              <Text style={styles.setNum}>{s.set_number}</Text>
              <TextInput
                style={styles.numInput}
                keyboardType="numeric"
                value={String(s.weight_kg)}
                onChangeText={(t) =>
                  updateSet(bIdx, sIdx, { weight_kg: Number(t.replace(/[^0-9.]/g, "")) || 0 })
                }
              />
              <TextInput
                style={styles.numInput}
                keyboardType="numeric"
                value={
                  block.exercise.exercise_type === "timed"
                    ? String(s.duration_seconds)
                    : String(s.reps)
                }
                onChangeText={(t) => {
                  const val = Number(t.replace(/[^0-9]/g, "")) || 0;
                  updateSet(
                    bIdx,
                    sIdx,
                    block.exercise.exercise_type === "timed"
                      ? { duration_seconds: val }
                      : { reps: val }
                  );
                }}
              />
              <View style={styles.setActions}>
                <Pressable
                  onPress={() => {
                    const next = !s.is_completed;
                    updateSet(bIdx, sIdx, { is_completed: next });
                    if (next) setRestSec(90);
                  }}
                  style={[styles.checkBtn, s.is_completed && styles.checkBtnActive]}
                >
                  <Check
                    color={s.is_completed ? COLORS.background : COLORS.textSecondary}
                    size={16}
                  />
                </Pressable>
                <Pressable onPress={() => removeSet(bIdx, sIdx)} style={styles.delBtn}>
                  <Trash2 color={COLORS.textMuted} size={15} />
                </Pressable>
              </View>
            </View>
          ))}

          <TextInput
            style={styles.notesInput}
            placeholder="Exercise notes (form cue, RPE...)"
            placeholderTextColor={COLORS.textMuted}
            value={block.notes}
            onChangeText={(t) =>
              setBlocks((prev) =>
                prev.map((b, i) => (i === bIdx ? { ...b, notes: t } : b))
              )
            }
          />

          <Button
            title="+ Add Set"
            variant="ghost"
            onPress={() => addSet(bIdx)}
            style={styles.addSetBtn}
          />
        </Card>
      ))}

      {/* Exercise Picker */}
      {showPicker ? (
        <Card style={styles.blockCard}>
          <Text style={styles.pickerTitle}>Select Exercise</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search chest, squat, curl..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQ}
            onChangeText={setSearchQ}
          />
          <ScrollView style={{ maxHeight: 240 }} nestedScrollEnabled>
            {(exercisesQuery.data ?? []).map((ex) => (
              <Pressable
                key={ex.id}
                onPress={() => addExercise(ex)}
                style={styles.pickerRow}
              >
                <View>
                  <Text style={styles.pickerName}>{ex.name}</Text>
                  <Text style={styles.pickerSub}>
                    {ex.category.toUpperCase()} • {ex.equipment}
                  </Text>
                </View>
                <Plus color={COLORS.primary} size={18} />
              </Pressable>
            ))}
          </ScrollView>
        </Card>
      ) : (
        <Button
          title="+ Add Exercise"
          variant="secondary"
          onPress={() => setShowPicker(true)}
          style={styles.addExBtn}
        />
      )}

      <Button
        title="Finish & Save Workout"
        onPress={finishWorkout}
        loading={saving}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topCard: { marginBottom: SPACING.md },
  titleInput: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: "800",
    marginBottom: SPACING.sm,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  restRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  restText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  restBtns: {
    flexDirection: "row",
    gap: 6,
  },
  restChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  restChipText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  blockCard: {
    marginBottom: SPACING.md,
  },
  blockHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
  },
  exName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  prevPerf: {
    color: COLORS.primary,
    fontSize: 12,
    marginTop: 2,
  },
  prevNone: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  setHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  colHeader: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    padding: 4,
    borderRadius: RADIUS.sm,
  },
  setRowDone: {
    backgroundColor: COLORS.successMuted,
  },
  setNum: {
    width: 34,
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  numInput: {
    flex: 1,
    height: 40,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    textAlign: "center",
    fontWeight: "700",
  },
  setActions: {
    width: 68,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 8,
  },
  checkBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  delBtn: {
    padding: 4,
  },
  notesInput: {
    marginTop: 4,
    height: 38,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  addSetBtn: {
    height: 38,
    marginTop: 4,
  },
  addExBtn: {
    marginBottom: SPACING.md,
  },
  pickerTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: SPACING.sm,
  },
  searchInput: {
    height: 42,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  pickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  pickerSub: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
});
