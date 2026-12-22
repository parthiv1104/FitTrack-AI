import * as SQLite from "expo-sqlite";

import { workoutsApi } from "./fitnessApi";
import { WorkoutExercisePayload } from "../types/fitness";

export interface OfflineWorkoutRecord {
  client_uuid: string;
  title: string;
  started_at: string;
  completed_at: string;
  duration_seconds: number;
  notes: string;
  workout_exercises: WorkoutExercisePayload[];
  synced: number;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync("fittrack_offline.db").then(async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS offline_workouts (
          client_uuid TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          started_at TEXT NOT NULL,
          completed_at TEXT NOT NULL,
          duration_seconds INTEGER NOT NULL,
          notes TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          synced INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return dbPromise;
}

export const offlineWorkoutDb = {
  async saveWorkout(record: Omit<OfflineWorkoutRecord, "synced">): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT OR REPLACE INTO offline_workouts
       (client_uuid, title, started_at, completed_at, duration_seconds, notes, payload_json, synced, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        record.client_uuid,
        record.title,
        record.started_at,
        record.completed_at,
        record.duration_seconds,
        record.notes,
        JSON.stringify(record.workout_exercises),
        new Date().toISOString(),
      ]
    );
  },

  async getPendingCount(): Promise<number> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM offline_workouts WHERE synced = 0"
    );
    return row?.cnt ?? 0;
  },

  async listLocalWorkouts(): Promise<OfflineWorkoutRecord[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<{
      client_uuid: string;
      title: string;
      started_at: string;
      completed_at: string;
      duration_seconds: number;
      notes: string;
      payload_json: string;
      synced: number;
    }>("SELECT * FROM offline_workouts ORDER BY created_at DESC LIMIT 30");

    return rows.map((r) => ({
      client_uuid: r.client_uuid,
      title: r.title,
      started_at: r.started_at,
      completed_at: r.completed_at,
      duration_seconds: r.duration_seconds,
      notes: r.notes,
      workout_exercises: JSON.parse(r.payload_json) as WorkoutExercisePayload[],
      synced: r.synced,
    }));
  },

  async syncPending(): Promise<{ synced: number; failed: number }> {
    const db = await getDb();
    const pending = await db.getAllAsync<{
      client_uuid: string;
      title: string;
      started_at: string;
      completed_at: string;
      duration_seconds: number;
      notes: string;
      payload_json: string;
    }>("SELECT * FROM offline_workouts WHERE synced = 0");

    let synced = 0;
    let failed = 0;
    for (const row of pending) {
      try {
        await workoutsApi.syncSession({
          client_uuid: row.client_uuid,
          title: row.title,
          status: "completed",
          started_at: row.started_at,
          completed_at: row.completed_at,
          duration_seconds: row.duration_seconds,
          notes: row.notes,
          workout_exercises: JSON.parse(row.payload_json) as WorkoutExercisePayload[],
        });
        await db.runAsync(
          "UPDATE offline_workouts SET synced = 1 WHERE client_uuid = ?",
          [row.client_uuid]
        );
        synced += 1;
      } catch {
        failed += 1;
      }
    }
    return { synced, failed };
  },
};
