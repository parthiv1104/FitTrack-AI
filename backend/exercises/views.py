from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from workouts.models import WorkoutExercise

from .models import Exercise
from .seed import ensure_default_exercises
from .serializers import ExerciseSerializer


class ExerciseListCreateView(generics.ListCreateAPIView):
    serializer_class = ExerciseSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        if not Exercise.objects.filter(is_custom=False).exists():
            ensure_default_exercises()

        qs = Exercise.objects.filter(Q(is_custom=False) | Q(owner=self.request.user))
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("q")
        if category and category != "all":
            qs = qs.filter(category=category)
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(target_muscle_group__icontains=search)
                | Q(equipment__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user, is_custom=True)


class ExercisePreviousPerformanceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk: int):
        last_entry = (
            WorkoutExercise.objects.filter(
                session__owner=request.user,
                session__status="completed",
                exercise_id=pk,
            )
            .select_related("session")
            .prefetch_related("sets")
            .order_by("-session__started_at")
            .first()
        )
        if not last_entry:
            return Response({"exercise_id": pk, "previous_session": None}, status=status.HTTP_200_OK)

        sets_data = [
            {
                "set_number": s.set_number,
                "weight_kg": float(s.weight_kg),
                "reps": s.reps,
                "duration_seconds": s.duration_seconds,
                "is_completed": s.is_completed,
            }
            for s in last_entry.sets.filter(is_completed=True)
        ]
        return Response(
            {
                "exercise_id": pk,
                "previous_session": {
                    "session_id": last_entry.session_id,
                    "date": last_entry.session.started_at.isoformat(),
                    "sets": sets_data,
                },
            },
            status=status.HTTP_200_OK,
        )
