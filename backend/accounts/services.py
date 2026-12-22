from dataclasses import dataclass


ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "lightly_active": 1.375,
    "moderately_active": 1.55,
    "very_active": 1.725,
    "extra_active": 1.9,
}

GOAL_CALORIE_ADJUSTMENTS = {
    "muscle_gain": 300,
    "fat_loss": -450,
    "body_recomposition": -150,
    "strength_improvement": 200,
    "general_fitness": 0,
}

PROTEIN_G_PER_KG = {
    "muscle_gain": 2.0,
    "fat_loss": 2.1,
    "body_recomposition": 2.0,
    "strength_improvement": 1.8,
    "general_fitness": 1.6,
}


@dataclass(frozen=True)
class NutritionTargets:
    bmr: int
    tdee: int
    daily_calorie_target: int
    daily_protein_g: int
    daily_carbs_g: int
    daily_fat_g: int
    daily_water_ml: int


def calculate_nutritional_targets(
    *,
    age: int,
    height_cm: float,
    weight_kg: float,
    gender: str,
    activity_level: str,
    fitness_goal: str,
) -> NutritionTargets:
    """
    Calculate transparent daily calorie and macro targets using Mifflin-St Jeor BMR.
    Returns integer targets ready to persist on UserProfile.
    """
    base_bmr = (10.0 * weight_kg) + (6.25 * height_cm) - (5.0 * age)
    if gender == "male":
        bmr = base_bmr + 5.0
    elif gender == "female":
        bmr = base_bmr - 161.0
    else:
        bmr = base_bmr - 78.0  # Neutral midpoint when gender is omitted/other

    multiplier = ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    tdee = bmr * multiplier
    calorie_delta = GOAL_CALORIE_ADJUSTMENTS.get(fitness_goal, 0)
    target_calories = max(1200, round(tdee + calorie_delta))

    protein_per_kg = PROTEIN_G_PER_KG.get(fitness_goal, 1.8)
    protein_g = max(60, round(weight_kg * protein_per_kg))

    # 25% of calories from fat (9 kcal/g), remainder from carbs (4 kcal/g)
    fat_g = max(40, round((target_calories * 0.25) / 9.0))
    remaining_kcal = max(200, target_calories - (protein_g * 4) - (fat_g * 9))
    carbs_g = max(50, round(remaining_kcal / 4.0))

    # Baseline hydration: 35 ml per kg of body weight
    water_ml = max(2000, round((weight_kg * 35.0) / 100.0) * 100)

    return NutritionTargets(
        bmr=round(bmr),
        tdee=round(tdee),
        daily_calorie_target=target_calories,
        daily_protein_g=protein_g,
        daily_carbs_g=carbs_g,
        daily_fat_g=fat_g,
        daily_water_ml=water_ml,
    )
