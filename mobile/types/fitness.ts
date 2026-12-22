export type ExerciseCategory =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "legs"
  | "abs"
  | "cardio";

export interface Exercise {
  id: number;
  name: string;
  category: ExerciseCategory;
  target_muscle_group: string;
  secondary_muscles: string;
  equipment: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  exercise_type: "weighted" | "bodyweight" | "timed";
  instructions: string;
  media_url: string;
  is_custom: boolean;
}

export interface ExerciseSetPayload {
  set_number: number;
  weight_kg: number;
  reps: number;
  duration_seconds: number;
  is_completed: boolean;
  is_warmup?: boolean;
}

export interface WorkoutExercisePayload {
  exercise_id: number;
  exercise_detail?: Exercise;
  order: number;
  notes: string;
  sets: ExerciseSetPayload[];
}

export interface WorkoutSession {
  id: number;
  plan: number | null;
  title: string;
  status: "in_progress" | "completed" | "canceled";
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  total_volume_kg: string;
  total_sets: number;
  notes: string;
  client_uuid: string;
  workout_exercises: WorkoutExercisePayload[];
}

export interface WorkoutPlan {
  id: number;
  name: string;
  split_type: "ppl" | "upper_lower" | "full_body" | "custom";
  description: string;
  is_active: boolean;
  schedules: {
    id?: number;
    day_of_week: number;
    day_label?: string;
    title: string;
    planned_exercises: {
      id?: number;
      exercise_id?: number;
      exercise_detail?: Exercise;
      order: number;
      target_sets: number;
      target_reps: string;
      rest_seconds: number;
    }[];
  }[];
}

export interface FoodItem {
  id: number;
  name: string;
  brand: string;
  serving_description: string;
  serving_grams: string;
  calories: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  fiber_g: string;
  is_vegetarian: boolean;
  is_custom: boolean;
}

export type MealCategory =
  | "breakfast"
  | "lunch"
  | "snacks"
  | "pre_workout"
  | "post_workout"
  | "dinner";

export interface Meal {
  id: number;
  date: string;
  category: MealCategory;
  notes: string;
  items: {
    id: number;
    food_detail: FoodItem;
    servings: string;
    calories: string;
    protein_g: string;
    carbs_g: string;
    fat_g: string;
  }[];
}

export interface NutritionDashboard {
  date: string;
  targets: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    water_ml: number;
  };
  consumed: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    water_ml: number;
  };
  remaining: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    water_ml: number;
  };
  meals: Meal[];
}

export interface BodyMetric {
  id: number;
  recorded_at: string;
  weight_kg: string;
  body_fat_pct: string | null;
  chest_cm: string | null;
  arms_cm: string | null;
  waist_cm: string | null;
  thighs_cm: string | null;
  hips_cm: string | null;
  notes: string;
}

export interface ProgressPhoto {
  id: number;
  image: string;
  pose: "front" | "side" | "back";
  weight_kg: string | null;
  taken_at: string;
  notes: string;
}

export interface AnalyticsSummary {
  days: number;
  total_workouts: number;
  weight_series: { date: string; weight_kg: number }[];
  weekly_volume: { week: string; volume_kg: number; sessions: number }[];
  muscle_frequency: { category: string; count: number }[];
  personal_records: {
    exercise_id: number;
    exercise_name: string;
    category: string;
    max_weight_kg: number;
    reps: number;
    estimated_1rm: number;
    achieved_at: string;
  }[];
  exercise_progression: { date: string; max_weight_kg: number }[];
  nutrition_series: { date: string; calories: number; protein_g: number }[];
}

export interface AIHistoryItem {
  id: number;
  kind: string;
  prompt: string;
  response_text: string;
  model_used: string;
  created_at: string;
}

export interface SubscriptionInfo {
  tier: "free" | "pro" | "premium";
  status: string;
  ai_requests_today: number;
  ai_daily_limit: number;
  billing_status: string;
  plans: {
    tier: string;
    name: string;
    price_monthly_inr: number;
    ai_daily_limit: number;
    features: string[];
  }[];
}
