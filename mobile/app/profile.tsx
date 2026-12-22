import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { useAuthStore } from "../store/authStore";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [loggingOut, setLoggingOut] = useState(false);

  const profile = user?.profile;

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
  };

  return (
    <ScreenContainer>
      <Card style={styles.card}>
        <Text style={styles.name}>{user?.full_name || "Athlete"}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Daily Nutritional Targets</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Calories</Text>
          <Text style={styles.value}>{profile?.daily_calorie_target ?? "-"} kcal</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Protein</Text>
          <Text style={styles.value}>{profile?.daily_protein_g ?? "-"} g</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Carbohydrates</Text>
          <Text style={styles.value}>{profile?.daily_carbs_g ?? "-"} g</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Fat</Text>
          <Text style={styles.value}>{profile?.daily_fat_g ?? "-"} g</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Water</Text>
          <Text style={styles.value}>{profile?.daily_water_ml ?? "-"} ml</Text>
        </View>
      </Card>

      <Button
        title="Update Onboarding Goals"
        variant="secondary"
        onPress={() => router.push("/(auth)/onboarding")}
        style={styles.btn}
      />

      <Button
        title="Sign Out"
        variant="ghost"
        onPress={handleLogout}
        loading={loggingOut}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: SPACING.lg,
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: "800",
  },
  email: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  value: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  btn: {
    marginBottom: SPACING.md,
  },
});
