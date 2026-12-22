from django.conf import settings
from django.db import models
from django.utils import timezone


class FoodItem(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="custom_foods",
    )
    name = models.CharField(max_length=140, db_index=True)
    brand = models.CharField(max_length=80, blank=True, default="")
    serving_description = models.CharField(max_length=80, default="100g")
    serving_grams = models.DecimalField(max_digits=7, decimal_places=2, default=100)
    calories = models.DecimalField(max_digits=7, decimal_places=2)
    protein_g = models.DecimalField(max_digits=6, decimal_places=2)
    carbs_g = models.DecimalField(max_digits=6, decimal_places=2)
    fat_g = models.DecimalField(max_digits=6, decimal_places=2)
    fiber_g = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    is_vegetarian = models.BooleanField(default=True)
    is_custom = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.serving_description})"


class NutritionGoal(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="nutrition_goal"
    )
    daily_calories = models.PositiveIntegerField(default=2200)
    daily_protein_g = models.PositiveIntegerField(default=140)
    daily_carbs_g = models.PositiveIntegerField(default=240)
    daily_fat_g = models.PositiveIntegerField(default=70)
    daily_water_ml = models.PositiveIntegerField(default=3000)
    updated_at = models.DateTimeField(auto_now=True)


class Meal(models.Model):
    class Category(models.TextChoices):
        BREAKFAST = "breakfast", "Breakfast"
        LUNCH = "lunch", "Lunch"
        SNACKS = "snacks", "Snacks"
        PRE_WORKOUT = "pre_workout", "Pre-workout"
        POST_WORKOUT = "post_workout", "Post-workout"
        DINNER = "dinner", "Dinner"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="meals"
    )
    date = models.DateField(default=timezone.localdate, db_index=True)
    category = models.CharField(max_length=20, choices=Category.choices)
    notes = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "created_at"]


class MealItem(models.Model):
    meal = models.ForeignKey(Meal, on_delete=models.CASCADE, related_name="items")
    food_item = models.ForeignKey(FoodItem, on_delete=models.PROTECT)
    servings = models.DecimalField(max_digits=6, decimal_places=2, default=1)
    # Persisted server-side calculations from FoodItem * servings
    calories = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    protein_g = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    carbs_g = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    fat_g = models.DecimalField(max_digits=7, decimal_places=2, default=0)

    def save(self, *args, **kwargs):
        factor = self.servings
        self.calories = self.food_item.calories * factor
        self.protein_g = self.food_item.protein_g * factor
        self.carbs_g = self.food_item.carbs_g * factor
        self.fat_g = self.food_item.fat_g * factor
        super().save(*args, **kwargs)


class WaterLog(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="water_logs"
    )
    date = models.DateField(default=timezone.localdate, db_index=True)
    amount_ml = models.PositiveIntegerField()
    logged_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-logged_at"]
