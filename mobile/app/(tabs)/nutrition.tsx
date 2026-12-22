import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Droplets, Plus, Trash2, Utensils } from "lucide-react-native";
import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { nutritionApi } from "../../services/fitnessApi";

export default function NutritionTabScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const dashQuery = useQuery({
    queryKey: ["nutrition-dashboard"],
    queryFn: () => nutritionApi.getDashboard(),
  });

  const waterMutation = useMutation({
    mutationFn: (amountMl: number) => nutritionApi.logWater(amountMl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-dashboard"] });
    },
    onError: () => Alert.alert("Error", "Could not log water intake."),
  });

  const deleteMealMutation = useMutation({
    mutationFn: nutritionApi.deleteMeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
    },
    onError: () => Alert.alert("Error", "Could not delete meal."),
  });

  const data = dashQuery.data;
  const targets = data?.targets ?? {
    calories: 2200,
    protein_g: 140,
    carbs_g: 240,
    fat_g: 70,
    water_ml: 3000,
  };
  const consumed = data?.consumed ?? {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    water_ml: 0,
  };
  const remaining = data?.remaining ?? targets;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Nutrition</Text>
        <Badge label={data?.date ?? "Today"} tone="lime" />
      </View>

      {/* Targets vs Consumed */}
      <Card style={styles.card}>
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{Math.round(consumed.calories)}</Text>
            <Text style={styles.kpiLabel}>Consumed kcal</Text>
            <Text style={styles.kpiSub}>
              {Math.round(remaining.calories)} of {targets.calories} left
            </Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiValue, { color: COLORS.primary }]}>
              {Math.round(consumed.protein_g)}g
            </Text>
            <Text style={styles.kpiLabel}>Protein</Text>
            <Text style={styles.kpiSub}>
              {Math.round(remaining.protein_g)}g of {targets.protein_g}g left
            </Text>
          </View>
        </View>

        <View style={styles.macroRow}>
          <View style={styles.macroCol}>
            <Text style={styles.macroLabel}>Carbs</Text>
            <Text style={styles.macroVal}>
              {Math.round(consumed.carbs_g)}/{targets.carbs_g}g
            </Text>
            <ProgressBar
              progress={consumed.carbs_g / Math.max(1, targets.carbs_g)}
              color={COLORS.warning}
              height={6}
            />
          </View>
          <View style={styles.macroCol}>
            <Text style={styles.macroLabel}>Fat</Text>
            <Text style={styles.macroVal}>
              {Math.round(consumed.fat_g)}/{targets.fat_g}g
            </Text>
            <ProgressBar
              progress={consumed.fat_g / Math.max(1, targets.fat_g)}
              color="#38BDF8"
              height={6}
            />
          </View>
        </View>
      </Card>

      {/* Water Tracker */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.titleWithIcon}>
            <Droplets color="#38BDF8" size={18} />
            <Text style={styles.cardTitle}>Hydration</Text>
          </View>
          <Text style={styles.waterValue}>
            {(consumed.water_ml / 1000).toFixed(2)}L / {(targets.water_ml / 1000).toFixed(1)}L
          </Text>
        </View>
        <ProgressBar
          progress={consumed.water_ml / Math.max(1, targets.water_ml)}
          color="#38BDF8"
          height={8}
        />
        <View style={styles.waterButtons}>
          {[250, 500, 750].map((ml) => (
            <Pressable
              key={ml}
              onPress={() => waterMutation.mutate(ml)}
              style={styles.waterChip}
            >
              <Plus color={COLORS.primary} size={14} />
              <Text style={styles.waterChipText}>{ml} ml</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Button
        title="Search Food & Log Meal"
        onPress={() => router.push("/food-search")}
        style={styles.logBtn}
      />

      {/* Logged Meals */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleWithIcon}>
          <Utensils color={COLORS.primary} size={18} />
          <Text style={styles.cardTitle}>Today&apos;s Meals</Text>
        </View>
      </View>

      {data?.meals?.length ? (
        data.meals.map((meal) => (
          <Card key={meal.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Badge label={meal.category.replace("_", " ")} tone="lime" />
              <Pressable onPress={() => deleteMealMutation.mutate(meal.id)}>
                <Trash2 color={COLORS.textMuted} size={16} />
              </Pressable>
            </View>
            {meal.items.map((item) => (
              <View key={item.id} style={styles.mealItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{item.food_detail.name}</Text>
                  <Text style={styles.foodServing}>
                    {Number(item.servings)} × {item.food_detail.serving_description}
                  </Text>
                </View>
                <View style={styles.foodRight}>
                  <Text style={styles.foodKcal}>{Math.round(Number(item.calories))} kcal</Text>
                  <Text style={styles.foodProt}>{Math.round(Number(item.protein_g))}g P</Text>
                </View>
              </View>
            ))}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.emptyText}>
            No meals logged today. Tap &quot;Search Food & Log Meal&quot; to add Paneer, Dal, Roti, Oats, Soy Chunks, Eggs, or custom foods.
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
  card: {
    marginBottom: SPACING.md,
  },
  kpiRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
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
    fontSize: 26,
    fontWeight: "800",
  },
  kpiLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  kpiSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  macroRow: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  macroCol: {
    flex: 1,
    gap: 4,
  },
  macroLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  macroVal: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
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
  waterValue: {
    color: "#38BDF8",
    fontSize: 13,
    fontWeight: "700",
  },
  waterButtons: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  waterChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  waterChipText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  logBtn: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    marginBottom: SPACING.sm,
  },
  mealItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 6,
  },
  foodName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  foodServing: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  foodRight: {
    alignItems: "flex-end",
  },
  foodKcal: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  foodProt: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: "600",
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
