import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { exercisesApi } from "../services/fitnessApi";
import { ExerciseCategory } from "../types/fitness";

const CATEGORIES: ("all" | ExerciseCategory)[] = [
  "all",
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "legs",
  "abs",
  "cardio",
];

export default function ExerciseLibraryScreen() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<"all" | ExerciseCategory>("all");
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipment, setEquipment] = useState("Dumbbell");

  const listQuery = useQuery({
    queryKey: ["exercises", category, q],
    queryFn: () => exercisesApi.list({ category, q: q || undefined }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      exercisesApi.create({
        name: name.trim(),
        category: category === "all" ? "chest" : category,
        target_muscle_group: muscle.trim() || "Primary Muscle",
        equipment: equipment.trim() || "Dumbbell",
        difficulty: "intermediate",
        exercise_type: "weighted",
      }),
    onSuccess: () => {
      setName("");
      setMuscle("");
      setShowAdd(false);
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
    },
    onError: () => Alert.alert("Error", "Could not create custom exercise."),
  });

  return (
    <ScreenContainer>
      <TextInput
        style={styles.search}
        placeholder="Search exercises, muscles, or equipment..."
        placeholderTextColor={COLORS.textMuted}
        value={q}
        onChangeText={setQ}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={styles.catContent}
      >
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat}
            onPress={() => setCategory(cat)}
            style={[styles.catChip, category === cat && styles.catChipActive]}
          >
            <Text style={[styles.catText, category === cat && styles.catTextActive]}>
              {cat.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Button
        title={showAdd ? "Cancel Custom Exercise" : "+ Add Custom Exercise"}
        variant="secondary"
        onPress={() => setShowAdd((v) => !v)}
        style={styles.addBtn}
      />

      {showAdd ? (
        <Card style={styles.card}>
          <Input label="Exercise Name" value={name} onChangeText={setName} placeholder="e.g., Cable Fly" />
          <Input label="Target Muscle" value={muscle} onChangeText={setMuscle} placeholder="e.g., Pectoralis Major" />
          <Input label="Equipment" value={equipment} onChangeText={setEquipment} placeholder="e.g., Cable" />
          <Button
            title="Save Exercise"
            onPress={() => createMutation.mutate()}
            loading={createMutation.isPending}
          />
        </Card>
      ) : null}

      {(listQuery.data ?? []).map((ex) => (
        <Card key={ex.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.exName}>{ex.name}</Text>
            <Badge label={ex.category} tone="lime" />
          </View>
          <Text style={styles.exMeta}>
            {ex.target_muscle_group} • {ex.equipment} • {ex.difficulty}
          </Text>
          {ex.instructions ? (
            <Text style={styles.exInst}>{ex.instructions}</Text>
          ) : null}
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  search: {
    height: 46,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  catScroll: {
    marginBottom: SPACING.md,
  },
  catContent: {
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  catTextActive: {
    color: COLORS.background,
  },
  addBtn: {
    marginBottom: SPACING.md,
  },
  card: {
    marginBottom: SPACING.md,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  exName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    flex: 1,
    paddingRight: 8,
  },
  exMeta: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  exInst: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
