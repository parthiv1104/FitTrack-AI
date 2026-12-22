import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Plus } from "lucide-react-native";
import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { nutritionApi } from "../services/fitnessApi";
import { FoodItem, MealCategory } from "../types/fitness";

const MEAL_CATEGORIES: { value: MealCategory; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "snacks", label: "Snacks" },
  { value: "pre_workout", label: "Pre-workout" },
  { value: "post_workout", label: "Post-workout" },
  { value: "dinner", label: "Dinner" },
];

export default function FoodSearchScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [q, setQ] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [category, setCategory] = useState<MealCategory>("lunch");
  const [servings, setServings] = useState("1");
  const [showCustom, setShowCustom] = useState(false);

  const [customName, setCustomName] = useState("");
  const [customCal, setCustomCal] = useState("200");
  const [customProt, setCustomProt] = useState("12");
  const [customCarbs, setCustomCarbs] = useState("20");
  const [customFat, setCustomFat] = useState("6");

  const foodsQuery = useQuery({
    queryKey: ["foods", q, vegOnly],
    queryFn: () => nutritionApi.searchFoods({ q: q || undefined, veg: vegOnly }),
  });

  const logMutation = useMutation({
    mutationFn: (food: FoodItem) =>
      nutritionApi.logMeal({
        category,
        items: [{ food_item_id: food.id, servings: Math.max(0.25, Number(servings) || 1) }],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      Alert.alert("Logged!", "Meal added to your daily nutrition log.");
      router.back();
    },
    onError: () => Alert.alert("Error", "Could not log meal."),
  });

  const createFoodMutation = useMutation({
    mutationFn: () =>
      nutritionApi.createCustomFood({
        name: customName.trim(),
        serving_description: "1 serving (100g)",
        serving_grams: 100,
        calories: Number(customCal) || 0,
        protein_g: Number(customProt) || 0,
        carbs_g: Number(customCarbs) || 0,
        fat_g: Number(customFat) || 0,
        is_vegetarian: true,
      }),
    onSuccess: () => {
      setCustomName("");
      setShowCustom(false);
      queryClient.invalidateQueries({ queryKey: ["foods"] });
    },
  });

  return (
    <ScreenContainer>
      <TextInput
        style={styles.search}
        placeholder="Search Paneer, Dal, Roti, Soy Chunks, Eggs..."
        placeholderTextColor={COLORS.textMuted}
        value={q}
        onChangeText={setQ}
      />

      {/* Meal Category */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={styles.catContent}
      >
        {MEAL_CATEGORIES.map((c) => (
          <Pressable
            key={c.value}
            onPress={() => setCategory(c.value)}
            style={[styles.catChip, category === c.value && styles.catChipActive]}
          >
            <Text style={[styles.catText, category === c.value && styles.catTextActive]}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.controlsRow}>
        <View style={styles.servingBox}>
          <Text style={styles.servingLabel}>Servings:</Text>
          <TextInput
            style={styles.servingInput}
            keyboardType="numeric"
            value={servings}
            onChangeText={setServings}
          />
        </View>
        <Pressable
          onPress={() => setVegOnly((v) => !v)}
          style={[styles.vegChip, vegOnly && styles.vegChipActive]}
        >
          <Text style={[styles.vegText, vegOnly && styles.vegTextActive]}>
            Veg Only
          </Text>
        </Pressable>
        <Pressable onPress={() => setShowCustom((v) => !v)} style={styles.customBtn}>
          <Text style={styles.customBtnText}>+ Custom</Text>
        </Pressable>
      </View>

      {showCustom ? (
        <Card style={styles.card}>
          <Input label="Food Name" value={customName} onChangeText={setCustomName} placeholder="e.g., Besan Chilla" />
          <View style={styles.macroInputs}>
            <View style={{ flex: 1 }}>
              <Input label="Calories" keyboardType="numeric" value={customCal} onChangeText={setCustomCal} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Protein (g)" keyboardType="numeric" value={customProt} onChangeText={setCustomProt} />
            </View>
          </View>
          <View style={styles.macroInputs}>
            <View style={{ flex: 1 }}>
              <Input label="Carbs (g)" keyboardType="numeric" value={customCarbs} onChangeText={setCustomCarbs} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Fat (g)" keyboardType="numeric" value={customFat} onChangeText={setCustomFat} />
            </View>
          </View>
          <Button
            title="Save Custom Food"
            onPress={() => createFoodMutation.mutate()}
            loading={createFoodMutation.isPending}
          />
        </Card>
      ) : null}

      {(foodsQuery.data ?? []).map((food) => (
        <Card key={food.id} style={styles.card}>
          <View style={styles.foodRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.foodName}>{food.name}</Text>
              <Text style={styles.foodMeta}>
                {food.serving_description} • {Math.round(Number(food.calories))} kcal •{" "}
                {food.protein_g}g P • {food.carbs_g}g C • {food.fat_g}g F
              </Text>
              {food.is_vegetarian ? <Badge label="Veg" tone="success" style={{ marginTop: 6 }} /> : null}
            </View>
            <Pressable
              onPress={() => logMutation.mutate(food)}
              style={styles.addFoodBtn}
            >
              <Plus color={COLORS.background} size={18} />
            </Pressable>
          </View>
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
  catScroll: { marginBottom: SPACING.md },
  catContent: { gap: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
  catTextActive: { color: COLORS.background },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: SPACING.md,
  },
  servingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 38,
  },
  servingLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "600" },
  servingInput: { color: COLORS.primary, fontSize: 14, fontWeight: "700", minWidth: 34, textAlign: "center" },
  vegChip: {
    paddingHorizontal: 12,
    height: 38,
    justifyContent: "center",
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vegChipActive: { backgroundColor: COLORS.successMuted, borderColor: COLORS.success },
  vegText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
  vegTextActive: { color: COLORS.success },
  customBtn: {
    marginLeft: "auto",
    paddingHorizontal: 12,
    height: 38,
    justifyContent: "center",
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
  },
  customBtnText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  card: { marginBottom: SPACING.md },
  macroInputs: { flexDirection: "row", gap: SPACING.sm },
  foodRow: { flexDirection: "row", alignItems: "center" },
  foodName: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "700" },
  foodMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 3 },
  addFoodBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
