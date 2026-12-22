from django.urls import path

from .views import ExerciseListCreateView, ExercisePreviousPerformanceView

urlpatterns = [
    path("", ExerciseListCreateView.as_view(), name="exercise-list-create"),
    path(
        "<int:pk>/previous-performance/",
        ExercisePreviousPerformanceView.as_view(),
        name="exercise-previous-performance",
    ),
]
