from django.contrib import admin

from .models import ExerciseSet, PlannedExercise, WorkoutExercise, WorkoutPlan, WorkoutSchedule, WorkoutSession


@admin.register(WorkoutPlan)
class WorkoutPlanAdmin(admin.ModelAdmin):
    list_display = ["name", "owner", "split_type", "is_active", "updated_at"]
    list_filter = ["split_type", "is_active"]
    search_fields = ["name", "owner__email"]


@admin.register(WorkoutSession)
class WorkoutSessionAdmin(admin.ModelAdmin):
    list_display = ["title", "owner", "status", "started_at", "total_sets", "total_volume_kg"]
    list_filter = ["status"]
    search_fields = ["title", "owner__email"]


admin.site.register(WorkoutSchedule)
admin.site.register(PlannedExercise)
admin.site.register(WorkoutExercise)
admin.site.register(ExerciseSet)
