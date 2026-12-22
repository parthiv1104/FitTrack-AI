from django.contrib import admin

from .models import FoodItem, Meal, MealItem, NutritionGoal, WaterLog


@admin.register(FoodItem)
class FoodItemAdmin(admin.ModelAdmin):
    list_display = ["name", "serving_description", "calories", "protein_g", "is_vegetarian", "is_custom"]
    list_filter = ["is_vegetarian", "is_custom"]
    search_fields = ["name", "brand"]


@admin.register(Meal)
class MealAdmin(admin.ModelAdmin):
    list_display = ["owner", "date", "category", "created_at"]
    list_filter = ["category", "date"]


admin.site.register(MealItem)
admin.site.register(NutritionGoal)
admin.site.register(WaterLog)
