import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { z } from "zod";

import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { ScreenContainer } from "../../components/ui/ScreenContainer";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { extractApiError } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessExperience,
  FitnessGoal,
  GenderOption,
} from "../../types/auth";

const onboardingSchema = z.object({
  age: z.number().min(13, "Min age 13").max(100, "Max age 100"),
  height_cm: z.number().min(100, "Min 100 cm").max(260, "Max 260 cm"),
  current_weight_kg: z.number().min(25, "Min 25 kg").max(350, "Max 350 kg"),
  target_weight_kg: z.number().min(25, "Min 25 kg").max(350, "Max 350 kg"),
  training_frequency: z.number().min(1, "1–7 days").max(7, "1–7 days"),
});

type OnboardingNumericForm = z.infer<typeof onboardingSchema>;

function ChipSelector<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <View style={styles.chipSection}>
      <Text style={styles.chipLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const p = user?.profile;

  const [gender, setGender] = useState<GenderOption>(p?.gender || "");
  const [experience, setExperience] = useState<FitnessExperience>(p?.fitness_experience || "intermediate");
  const [goal, setGoal] = useState<FitnessGoal>(p?.fitness_goal || "muscle_gain");
  const [diet, setDiet] = useState<DietaryPreference>(p?.dietary_preference || "vegetarian");
  const [activity, setActivity] = useState<ActivityLevel>(p?.activity_level || "moderately_active");
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingNumericForm>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      age: p?.age ?? 25,
      height_cm: p?.height_cm ? Number(p.height_cm) : 175,
      current_weight_kg: p?.current_weight_kg ? Number(p.current_weight_kg) : 70,
      target_weight_kg: p?.target_weight_kg ? Number(p.target_weight_kg) : 74,
      training_frequency: p?.training_frequency ?? 4,
    },
  });

  const onSubmit = async (values: OnboardingNumericForm) => {
    setApiError(null);
    try {
      await completeOnboarding({
        ...values,
        gender,
        fitness_experience: experience,
        fitness_goal: goal,
        dietary_preference: diet,
        activity_level: activity,
      });
      router.replace("/(tabs)");
    } catch (err) {
      setApiError(extractApiError(err));
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.kicker}>PERSONALIZATION</Text>
        <Text style={styles.title}>
          Hi {user?.full_name?.split(" ")[0] || "Athlete"}, set your baseline
        </Text>
        <Text style={styles.subtitle}>
          We use Mifflin-St Jeor & your goal to compute transparent daily calorie and macro targets.
        </Text>
      </View>

      {apiError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{apiError}</Text>
        </View>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Body Metrics</Text>
        <View style={styles.row}>
          <View style={styles.half}>
            <Controller
              control={control}
              name="age"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Age"
                  keyboardType="numeric"
                  value={value ? String(value) : ""}
                  onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)}
                  error={errors.age?.message}
                />
              )}
            />
          </View>
          <View style={styles.half}>
            <Controller
              control={control}
              name="height_cm"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Height (cm)"
                  keyboardType="numeric"
                  value={value ? String(value) : ""}
                  onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)}
                  error={errors.height_cm?.message}
                />
              )}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.half}>
            <Controller
              control={control}
              name="current_weight_kg"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Current Weight (kg)"
                  keyboardType="numeric"
                  value={value ? String(value) : ""}
                  onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)}
                  error={errors.current_weight_kg?.message}
                />
              )}
            />
          </View>
          <View style={styles.half}>
            <Controller
              control={control}
              name="target_weight_kg"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Target Weight (kg)"
                  keyboardType="numeric"
                  value={value ? String(value) : ""}
                  onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)}
                  error={errors.target_weight_kg?.message}
                />
              )}
            />
          </View>
        </View>

        <ChipSelector
          label="Gender (optional)"
          value={gender}
          onChange={setGender}
          options={[
            { value: "male", label: "Male" },
            { value: "female", label: "Female" },
            { value: "other", label: "Other" },
            { value: "prefer_not_to_say", label: "Skip" },
          ]}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Training & Nutrition</Text>

        <ChipSelector
          label="Fitness Goal"
          value={goal}
          onChange={setGoal}
          options={[
            { value: "muscle_gain", label: "Muscle Gain" },
            { value: "fat_loss", label: "Fat Loss" },
            { value: "body_recomposition", label: "Recomp" },
            { value: "strength_improvement", label: "Strength" },
            { value: "general_fitness", label: "General" },
          ]}
        />

        <ChipSelector
          label="Experience"
          value={experience}
          onChange={setExperience}
          options={[
            { value: "beginner", label: "Beginner" },
            { value: "intermediate", label: "Intermediate" },
            { value: "advanced", label: "Advanced" },
          ]}
        />

        <ChipSelector
          label="Dietary Preference"
          value={diet}
          onChange={setDiet}
          options={[
            { value: "vegetarian", label: "Vegetarian" },
            { value: "eggetarian", label: "Eggetarian" },
            { value: "vegan", label: "Vegan" },
            { value: "non_vegetarian", label: "Non-Veg" },
          ]}
        />

        <ChipSelector
          label="Activity Level"
          value={activity}
          onChange={setActivity}
          options={[
            { value: "sedentary", label: "Sedentary" },
            { value: "lightly_active", label: "Light" },
            { value: "moderately_active", label: "Moderate" },
            { value: "very_active", label: "Very Active" },
          ]}
        />

        <Controller
          control={control}
          name="training_frequency"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Workouts per week (1–7)"
              keyboardType="numeric"
              value={value ? String(value) : ""}
              onChangeText={(t) => onChange(Number(t.replace(/[^0-9]/g, "")) || 0)}
              error={errors.training_frequency?.message}
            />
          )}
        />
      </Card>

      <Button
        title="Calculate Targets & Continue"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: SPACING.lg,
  },
  kicker: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  half: {
    flex: 1,
  },
  chipSection: {
    marginBottom: SPACING.md,
  },
  chipLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextSelected: {
    color: COLORS.primary,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerMuted,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorBannerText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "600",
  },
});
