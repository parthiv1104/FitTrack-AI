import { useQuery } from "@tanstack/react-query";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { workoutsApi } from "../services/fitnessApi";
import { offlineWorkoutDb } from "../services/offlineDb";

export default function WorkoutHistoryScreen() {
  const cloudQuery = useQuery({
    queryKey: ["workout-sessions"],
    queryFn: workoutsApi.listSessions,
  });

  const localQuery = useQuery({
    queryKey: ["local-workouts"],
    queryFn: offlineWorkoutDb.listLocalWorkouts,
  });

  const sessions = cloudQuery.data?.results ?? [];
  const pendingLocal = (localQuery.data ?? []).filter((w) => w.synced === 0);

  return (
    <ScreenContainer>
      {pendingLocal.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pending Offline Sync (SQLite)</Text>
          {pendingLocal.map((w) => (
            <Card key={w.client_uuid} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{w.title}</Text>
                <Badge label="Offline" tone="warning" />
              </View>
              <Text style={styles.meta}>
                {w.started_at.slice(0, 10)} • {Math.round(w.duration_seconds / 60)} min
              </Text>
            </Card>
          ))}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Completed Workouts</Text>
      {sessions.length === 0 ? (
        <Card>
          <Text style={styles.empty}>No completed workouts synced yet.</Text>
        </Card>
      ) : (
        sessions.map((s) => (
          <Card key={s.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{s.title}</Text>
              <Badge label={s.status} tone="success" />
            </View>
            <Text style={styles.meta}>
              {s.started_at.slice(0, 10)} • {s.total_sets} sets •{" "}
              {Number(s.total_volume_kg).toLocaleString()} kg volume •{" "}
              {Math.round(s.duration_seconds / 60)} min
            </Text>
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: SPACING.lg },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: SPACING.md,
  },
  card: { marginBottom: SPACING.md },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  title: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "700" },
  meta: { color: COLORS.textSecondary, fontSize: 12 },
  empty: { color: COLORS.textSecondary, fontSize: 13 },
});
