import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { analyticsApi } from "../services/fitnessApi";

export default function BodyMeasurementsScreen() {
  const queryClient = useQueryClient();
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [chest, setChest] = useState("");
  const [arms, setArms] = useState("");
  const [thighs, setThighs] = useState("");

  const metricsQuery = useQuery({
    queryKey: ["body-metrics"],
    queryFn: analyticsApi.listBodyMetrics,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      analyticsApi.addBodyMetric({
        weight_kg: Number(weight),
        waist_cm: waist ? Number(waist) : undefined,
        chest_cm: chest ? Number(chest) : undefined,
        arms_cm: arms ? Number(arms) : undefined,
        thighs_cm: thighs ? Number(thighs) : undefined,
      }),
    onSuccess: () => {
      setWeight("");
      setWaist("");
      setChest("");
      setArms("");
      setThighs("");
      queryClient.invalidateQueries({ queryKey: ["body-metrics"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      Alert.alert("Saved", "Body measurement recorded.");
    },
    onError: () => Alert.alert("Invalid Input", "Enter a valid weight in kg."),
  });

  return (
    <ScreenContainer>
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Log Measurements</Text>
        <Input
          label="Weight (kg) *"
          keyboardType="numeric"
          placeholder="e.g., 72.5"
          value={weight}
          onChangeText={setWeight}
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <Input label="Waist (cm)" keyboardType="numeric" value={waist} onChangeText={setWaist} />
          </View>
          <View style={styles.half}>
            <Input label="Chest (cm)" keyboardType="numeric" value={chest} onChangeText={setChest} />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>
            <Input label="Arms (cm)" keyboardType="numeric" value={arms} onChangeText={setArms} />
          </View>
          <View style={styles.half}>
            <Input label="Thighs (cm)" keyboardType="numeric" value={thighs} onChangeText={setThighs} />
          </View>
        </View>
        <Button
          title="Save Measurement"
          onPress={() => addMutation.mutate()}
          loading={addMutation.isPending}
        />
      </Card>

      <Text style={styles.sectionTitle}>History</Text>
      {(metricsQuery.data ?? []).map((m) => (
        <Card key={m.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.weight}>{m.weight_kg} kg</Text>
            <Text style={styles.date}>{m.recorded_at}</Text>
          </View>
          <Text style={styles.details}>
            {[
              m.waist_cm ? `Waist ${m.waist_cm}cm` : null,
              m.chest_cm ? `Chest ${m.chest_cm}cm` : null,
              m.arms_cm ? `Arms ${m.arms_cm}cm` : null,
              m.thighs_cm ? `Thighs ${m.thighs_cm}cm` : null,
            ]
              .filter(Boolean)
              .join(" • ") || "Weight check-in"}
          </Text>
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: SPACING.md },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: SPACING.md,
  },
  row: { flexDirection: "row", gap: SPACING.md },
  half: { flex: 1 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  weight: { color: COLORS.primary, fontSize: 18, fontWeight: "800" },
  date: { color: COLORS.textSecondary, fontSize: 12 },
  details: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
});
