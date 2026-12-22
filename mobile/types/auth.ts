export type GenderOption = "male" | "female" | "other" | "prefer_not_to_say" | "";
export type FitnessExperience = "beginner" | "intermediate" | "advanced";
export type FitnessGoal =
  | "muscle_gain"
  | "fat_loss"
  | "body_recomposition"
  | "strength_improvement"
  | "general_fitness";
export type DietaryPreference = "vegetarian" | "eggetarian" | "vegan" | "non_vegetarian";
export type ActivityLevel =
  | "sedentary"
  | "lightly_active"
  | "moderately_active"
  | "very_active"
  | "extra_active";

export interface UserProfile {
  age: number | null;
  height_cm: string | null;
  current_weight_kg: string | null;
  target_weight_kg: string | null;
  gender: GenderOption;
  fitness_experience: FitnessExperience;
  fitness_goal: FitnessGoal;
  training_frequency: number;
  dietary_preference: DietaryPreference;
  activity_level: ActivityLevel;
  daily_calorie_target: number;
  daily_protein_g: number;
  daily_carbs_g: number;
  daily_fat_g: number;
  daily_water_ml: number;
  onboarding_completed: boolean;
  updated_at: string;
}

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  date_joined: string;
  profile: UserProfile;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: AuthUser;
}

export interface OnboardingPayload {
  full_name?: string;
  age: number;
  height_cm: number;
  current_weight_kg: number;
  target_weight_kg: number;
  gender?: GenderOption;
  fitness_experience: FitnessExperience;
  fitness_goal: FitnessGoal;
  training_frequency: number;
  dietary_preference: DietaryPreference;
  activity_level: ActivityLevel;
}
