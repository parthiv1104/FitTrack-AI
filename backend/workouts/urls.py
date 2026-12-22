from django.urls import path

from .views import (
    WorkoutPlanDetailView,
    WorkoutPlanListCreateView,
    WorkoutSessionDetailView,
    WorkoutSessionListCreateView,
    WorkoutSessionSyncView,
)

urlpatterns = [
    path("plans/", WorkoutPlanListCreateView.as_view(), name="workout-plan-list"),
    path("plans/<int:pk>/", WorkoutPlanDetailView.as_view(), name="workout-plan-detail"),
    path("sessions/", WorkoutSessionListCreateView.as_view(), name="workout-session-list"),
    path("sessions/sync/", WorkoutSessionSyncView.as_view(), name="workout-session-sync"),
    path("sessions/<int:pk>/", WorkoutSessionDetailView.as_view(), name="workout-session-detail"),
]
