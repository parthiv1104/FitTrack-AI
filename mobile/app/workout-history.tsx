import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ChevronRight, Play } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { ScreenContainer } from "../components/ui/ScreenContainer";
import { COLORS, SPACING } from "../constants/theme";
import { workoutsApi } from "../services/fitnessApi";
import { offlineWorkoutDb } from "../services/offlineDb";

export default function WorkoutHistoryScreen() {
  const router = useRouter();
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
          <Pressable
            key={s.id}
            onPress={() =>
              router.push({ pathname: "/workout-detail", params: { id: String(s.id) } })
            }
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{s.title}</Text>
                <View style={styles.badges}>
                  <Badge label={s.status} tone="success" />
                  <ChevronRight color={COLORS.textMuted} size={16} />
                </View>
              </View>
              <Text style={styles.meta}>
                {s.started_at.slice(0, 10)} • {s.total_sets} sets •{" "}
                {Number(s.total_volume_kg).toLocaleString()} kg volume •{" "}
                {Math.round(s.duration_seconds / 60)} min
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/active-workout",
                    params: { repeatSessionId: String(s.id) },
                  })
                }
                style={styles.repeatLink}
              >
                <Play color={COLORS.primary} size={13} />
                <Text style={styles.repeatText}>Repeat & Edit Today</Text>
              </Pressable>
            </Card>
          </Pressable>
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
  title: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "700", flex: 1 },
  badges: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { color: COLORS.textSecondary, fontSize: 12 },
  repeatLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    alignSelf: "flex-start",
  },
  repeatText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  empty: { color: COLORS.textSecondary, fontSize: 13 },
});
