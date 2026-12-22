import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { notificationsApi } from "../services/fitnessApi";
import { useAuthStore } from "../store/authStore";

export default function SettingsScreen() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [workoutReminder, setWorkoutReminder] = useState(true);
  const [waterReminder, setWaterReminder] = useState(true);

  const prefQuery = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: notificationsApi.getPreferences,
  });

  useEffect(() => {
    if (prefQuery.data) {
      setWorkoutReminder(Boolean(prefQuery.data.workout_reminders_enabled));
      setWaterReminder(Boolean(prefQuery.data.water_reminders_enabled));
    }
  }, [prefQuery.data]);

  const scheduleTestReminder = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Enable notifications in system settings.");
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "FitTrack AI",
        body: "Time to train! Log your sets & hit your protein goal today.",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
      },
    });
    await notificationsApi.updatePreferences({
      workout_reminders_enabled: workoutReminder,
      water_reminders_enabled: waterReminder,
    });
    Alert.alert("Scheduled", "Test reminder will fire in 5 seconds & preferences saved.");
  };

  return (
    <ScreenContainer>
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Reminders</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Daily Workout Reminder (6:00 PM)</Text>
          <Switch
            value={workoutReminder}
            onValueChange={setWorkoutReminder}
            trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }}
          />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Hydration Reminders (Every 2h)</Text>
          <Switch
            value={waterReminder}
            onValueChange={setWaterReminder}
            trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }}
          />
        </View>
        <Button
          title="Save & Test Notification (5s)"
          variant="secondary"
          onPress={scheduleTestReminder}
          style={{ marginTop: SPACING.md }}
        />
      </Card>

      <Button
        title="Manage Subscription (Free / Pro / Premium)"
        variant="secondary"
        onPress={() => router.push("/subscription")}
        style={styles.btn}
      />

      <Button
        title="Profile & Macro Targets"
        variant="secondary"
        onPress={() => router.push("/profile")}
        style={styles.btn}
      />

      <Button title="Sign Out" variant="ghost" onPress={logout} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: SPACING.lg },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: { color: COLORS.textPrimary, fontSize: 14, flex: 1, paddingRight: 8 },
  btn: { marginBottom: SPACING.md },
});
