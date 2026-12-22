import uuid

from django.conf import settings
from django.db import models

from exercises.models import Exercise


class WorkoutPlan(models.Model):
    class SplitType(models.TextChoices):
        PPL = "ppl", "Push / Pull / Legs"
        UPPER_LOWER = "upper_lower", "Upper / Lower"
        FULL_BODY = "full_body", "Full Body"
        CUSTOM = "custom", "Custom"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workout_plans"
    )
    name = models.CharField(max_length=120)
    split_type = models.CharField(
        max_length=20, choices=SplitType.choices, default=SplitType.CUSTOM
    )
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.owner.email})"


class WorkoutSchedule(models.Model):
    class DayOfWeek(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    plan = models.ForeignKey(WorkoutPlan, on_delete=models.CASCADE, related_name="schedules")
    day_of_week = models.PositiveSmallIntegerField(choices=DayOfWeek.choices)
    title = models.CharField(max_length=100)
    exercises = models.ManyToManyField(Exercise, through="PlannedExercise", related_name="schedules")

    class Meta:
        ordering = ["day_of_week"]
        unique_together = ("plan", "day_of_week")

    def __str__(self) -> str:
        return f"{self.plan.name} - {self.get_day_of_week_display()}: {self.title}"


class PlannedExercise(models.Model):
    schedule = models.ForeignKey(
        WorkoutSchedule, on_delete=models.CASCADE, related_name="planned_exercises"
    )
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    order = models.PositiveSmallIntegerField(default=0)
    target_sets = models.PositiveSmallIntegerField(default=3)
    target_reps = models.CharField(max_length=20, default="8-12")
    rest_seconds = models.PositiveSmallIntegerField(default=90)

    class Meta:
        ordering = ["order", "id"]


class WorkoutSession(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        CANCELED = "canceled", "Canceled"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workout_sessions"
    )
    plan = models.ForeignKey(
        WorkoutPlan, on_delete=models.SET_NULL, null=True, blank=True, related_name="sessions"
    )
    title = models.CharField(max_length=140)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.IN_PROGRESS
    )
    started_at = models.DateTimeField()
    completed_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    total_volume_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_sets = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True, default="")
    # Prevents duplicate syncs from offline SQLite queue
    client_uuid = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.title} ({self.owner.email})"


class WorkoutExercise(models.Model):
    session = models.ForeignKey(
        WorkoutSession, on_delete=models.CASCADE, related_name="workout_exercises"
    )
    exercise = models.ForeignKey(Exercise, on_delete=models.PROTECT)
    order = models.PositiveSmallIntegerField(default=0)
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["order", "id"]


class ExerciseSet(models.Model):
    workout_exercise = models.ForeignKey(
        WorkoutExercise, on_delete=models.CASCADE, related_name="sets"
    )
    set_number = models.PositiveSmallIntegerField(default=1)
    weight_kg = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    reps = models.PositiveSmallIntegerField(default=0)
    duration_seconds = models.PositiveIntegerField(default=0)
    is_completed = models.BooleanField(default=False)
    is_warmup = models.BooleanField(default=False)

    class Meta:
        ordering = ["set_number", "id"]
