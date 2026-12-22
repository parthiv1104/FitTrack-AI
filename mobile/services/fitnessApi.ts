import { apiClient } from "./api";
import {
  AIHistoryItem,
  AnalyticsSummary,
  BodyMetric,
  Exercise,
  FoodItem,
  MealCategory,
  NutritionDashboard,
  ProgressPhoto,
  SubscriptionInfo,
  WorkoutExercisePayload,
  WorkoutPlan,
  WorkoutSession,
} from "../types/fitness";

export const exercisesApi = {
  async list(params?: { category?: string; q?: string }): Promise<Exercise[]> {
    const res = await apiClient.get<Exercise[]>("/exercises/", { params });
    return res.data;
  },
  async create(payload: Partial<Exercise>): Promise<Exercise> {
    const res = await apiClient.post<Exercise>("/exercises/", payload);
    return res.data;
  },
  async previousPerformance(exerciseId: number): Promise<{
    previous_session: {
      session_id: number;
      date: string;
      sets: { set_number: number; weight_kg: number; reps: number; duration_seconds: number }[];
    } | null;
  }> {
    const res = await apiClient.get(`/exercises/${exerciseId}/previous-performance/`);
    return res.data;
  },
};

export const workoutsApi = {
  async listPlans(): Promise<WorkoutPlan[]> {
    const res = await apiClient.get<WorkoutPlan[]>("/workouts/plans/");
    return res.data;
  },
  async createPlan(payload: {
    name: string;
    split_type: WorkoutPlan["split_type"];
    description?: string;
    schedules: {
      day_of_week: number;
      title: string;
      planned_exercises: {
        exercise_id: number;
        order: number;
        target_sets: number;
        target_reps: string;
        rest_seconds: number;
      }[];
    }[];
  }): Promise<WorkoutPlan> {
    const res = await apiClient.post<WorkoutPlan>("/workouts/plans/", payload);
    return res.data;
  },
  async deletePlan(id: number): Promise<void> {
    await apiClient.delete(`/workouts/plans/${id}/`);
  },
  async listSessions(): Promise<{ results: WorkoutSession[] }> {
    const res = await apiClient.get<{ results: WorkoutSession[] }>("/workouts/sessions/");
    return res.data;
  },
  async getSession(id: number): Promise<WorkoutSession> {
    const res = await apiClient.get<WorkoutSession>(`/workouts/sessions/${id}/`);
    return res.data;
  },
  async updateSession(
    id: number,
    payload: {
      title?: string;
      notes?: string;
      workout_exercises?: WorkoutExercisePayload[];
    }
  ): Promise<WorkoutSession> {
    const res = await apiClient.patch<WorkoutSession>(`/workouts/sessions/${id}/`, payload);
    return res.data;
  },
  async deleteSession(id: number): Promise<void> {
    await apiClient.delete(`/workouts/sessions/${id}/`);
  },
  async syncSession(payload: {
    title: string;
    status: "completed" | "in_progress";
    started_at: string;
    completed_at?: string;
    duration_seconds: number;
    notes?: string;
    client_uuid: string;
    workout_exercises: WorkoutExercisePayload[];
  }): Promise<WorkoutSession> {
    const res = await apiClient.post<WorkoutSession>("/workouts/sessions/sync/", payload);
    return res.data;
  },
};

export const nutritionApi = {
  async getDashboard(date?: string): Promise<NutritionDashboard> {
    const res = await apiClient.get<NutritionDashboard>("/nutrition/dashboard/", {
      params: date ? { date } : undefined,
    });
    return res.data;
  },
  async searchFoods(params?: { q?: string; veg?: boolean }): Promise<FoodItem[]> {
    const res = await apiClient.get<FoodItem[]>("/nutrition/foods/", {
      params: {
        q: params?.q || undefined,
        veg: params?.veg ? "true" : undefined,
      },
    });
    return res.data;
  },
  async createCustomFood(payload: {
    name: string;
    serving_description: string;
    serving_grams: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    is_vegetarian: boolean;
  }): Promise<FoodItem> {
    const res = await apiClient.post<FoodItem>("/nutrition/foods/", payload);
    return res.data;
  },
  async logMeal(payload: {
    category: MealCategory;
    date?: string;
    notes?: string;
    items: { food_item_id: number; servings: number }[];
  }) {
    const res = await apiClient.post("/nutrition/meals/", payload);
    return res.data;
  },
  async deleteMeal(id: number): Promise<void> {
    await apiClient.delete(`/nutrition/meals/${id}/`);
  },
  async logWater(amount_ml: number, date?: string) {
    const res = await apiClient.post("/nutrition/water/", { amount_ml, date });
    return res.data;
  },
};

export const analyticsApi = {
  async getSummary(days = 30, exerciseId?: number): Promise<AnalyticsSummary> {
    const res = await apiClient.get<AnalyticsSummary>("/analytics/summary/", {
      params: { days, exercise_id: exerciseId },
    });
    return res.data;
  },
  async listBodyMetrics(): Promise<BodyMetric[]> {
    const res = await apiClient.get<BodyMetric[]>("/analytics/body-metrics/");
    return res.data;
  },
  async addBodyMetric(payload: {
    weight_kg: number;
    chest_cm?: number;
    arms_cm?: number;
    waist_cm?: number;
    thighs_cm?: number;
    notes?: string;
  }): Promise<BodyMetric> {
    const res = await apiClient.post<BodyMetric>("/analytics/body-metrics/", payload);
    return res.data;
  },
  async listProgressPhotos(): Promise<ProgressPhoto[]> {
    const res = await apiClient.get<ProgressPhoto[]>("/analytics/progress-photos/");
    return res.data;
  },
  async uploadProgressPhoto(formData: FormData): Promise<ProgressPhoto> {
    const res = await apiClient.post<ProgressPhoto>("/analytics/progress-photos/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
};

export const aiCoachApi = {
  async getHistory(): Promise<{
    history: AIHistoryItem[];
    usage: { tier: string; used_today: number; daily_limit: number };
  }> {
    const res = await apiClient.get("/ai-coach/chat/");
    return res.data;
  },
  async ask(prompt: string, kind = "chat"): Promise<{
    recommendation: AIHistoryItem;
    usage: { tier: string; used_today: number; daily_limit: number };
  }> {
    const res = await apiClient.post("/ai-coach/chat/", { prompt, kind });
    return res.data;
  },
};

export const subscriptionsApi = {
  async getMe(): Promise<SubscriptionInfo> {
    const res = await apiClient.get<SubscriptionInfo>("/subscriptions/me/");
    return res.data;
  },
};

export const notificationsApi = {
  async getPreferences() {
    const res = await apiClient.get("/notifications/preferences/");
    return res.data;
  },
  async updatePreferences(payload: Record<string, unknown>) {
    const res = await apiClient.patch("/notifications/preferences/", payload);
    return res.data;
  },
};
