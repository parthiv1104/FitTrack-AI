from django.conf import settings
from django.db import models


class Exercise(models.Model):
    class Category(models.TextChoices):
        CHEST = "chest", "Chest"
        BACK = "back", "Back"
        SHOULDERS = "shoulders", "Shoulders"
        BICEPS = "biceps", "Biceps"
        TRICEPS = "triceps", "Triceps"
        LEGS = "legs", "Legs"
        ABS = "abs", "Abs"
        CARDIO = "cardio", "Cardio"

    class Difficulty(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"

    class ExerciseType(models.TextChoices):
        WEIGHTED = "weighted", "Weighted"
        BODYWEIGHT = "bodyweight", "Bodyweight"
        TIMED = "timed", "Timed"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="custom_exercises",
    )
    name = models.CharField(max_length=120, db_index=True)
    category = models.CharField(max_length=24, choices=Category.choices, db_index=True)
    target_muscle_group = models.CharField(max_length=80)
    secondary_muscles = models.CharField(max_length=160, blank=True, default="")
    equipment = models.CharField(max_length=80, default="Barbell")
    difficulty = models.CharField(
        max_length=20, choices=Difficulty.choices, default=Difficulty.INTERMEDIATE
    )
    exercise_type = models.CharField(
        max_length=20, choices=ExerciseType.choices, default=ExerciseType.WEIGHTED
    )
    instructions = models.TextField(blank=True, default="")
    media_url = models.URLField(blank=True, default="")
    is_custom = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.category})"
