from django.urls import path

from .views import (
    DailyNutritionDashboardView,
    FoodItemListCreateView,
    MealDetailView,
    MealListCreateView,
    WaterLogCreateListView,
)

urlpatterns = [
    path("dashboard/", DailyNutritionDashboardView.as_view(), name="nutrition-dashboard"),
    path("foods/", FoodItemListCreateView.as_view(), name="food-list-create"),
    path("meals/", MealListCreateView.as_view(), name="meal-list-create"),
    path("meals/<int:pk>/", MealDetailView.as_view(), name="meal-detail"),
    path("water/", WaterLogCreateListView.as_view(), name="water-list-create"),
]
