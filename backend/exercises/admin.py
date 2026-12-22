from django.contrib import admin

from .models import Exercise


@admin.register(Exercise)
class ExerciseAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "equipment", "difficulty", "exercise_type", "is_custom"]
    list_filter = ["category", "difficulty", "exercise_type", "is_custom"]
    search_fields = ["name", "target_muscle_group", "equipment"]
