from collections import defaultdict
from datetime import timedelta
from django.db.models import Sum
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, parsers, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from nutrition.models import MealItem
from workouts.models import ExerciseSet, WorkoutSession

from .models import BodyMetric, ProgressPhoto
from .serializers import BodyMetricSerializer, ProgressPhotoSerializer


class BodyMetricListCreateView(generics.ListCreateAPIView):
    serializer_class = BodyMetricSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return BodyMetric.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class BodyMetricDeleteView(generics.DestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return BodyMetric.objects.filter(owner=self.request.user)


class ProgressPhotoListCreateView(generics.ListCreateAPIView):
    serializer_class = ProgressPhotoSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]
    pagination_class = None

    def get_queryset(self):
        return ProgressPhoto.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ProgressPhotoDeleteView(generics.DestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ProgressPhoto.objects.filter(owner=self.request.user)


class ProgressPhotoImageView(APIView):
    """Serves progress photo bytes only to the authenticated owner."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk: int):
        photo = get_object_or_404(ProgressPhoto, pk=pk, owner=request.user)
        return FileResponse(photo.image.open("rb"), content_type="image/jpeg")


class AnalyticsSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            days = max(7, min(365, int(request.query_params.get("days", 30))))
        except ValueError:
            days = 30

        today = timezone.localdate()
        since_date = today - timedelta(days=days)

        # 1. Body weight progression
        metrics = BodyMetric.objects.filter(
            owner=request.user, recorded_at__gte=since_date
        ).order_by("recorded_at")
        weight_series = [
            {"date": m.recorded_at.isoformat(), "weight_kg": float(m.weight_kg)}
            for m in metrics
        ]

        # 2. Workout sessions & weekly volume
        sessions = WorkoutSession.objects.filter(
            owner=request.user,
            status="completed",
            started_at__date__gte=since_date,
        ).prefetch_related("workout_exercises__exercise", "workout_exercises__sets")

        weekly_map: dict[str, dict] = defaultdict(lambda: {"volume_kg": 0.0, "sessions": 0})
        muscle_counts: dict[str, int] = defaultdict(int)
        pr_map: dict[int, dict] = {}

        for s in sessions:
            week_start = (s.started_at.date() - timedelta(days=s.started_at.date().weekday())).isoformat()
            weekly_map[week_start]["volume_kg"] += float(s.total_volume_kg)
            weekly_map[week_start]["sessions"] += 1

            for w_ex in s.workout_exercises.all():
                muscle_counts[w_ex.exercise.category] += 1
                for es in w_ex.sets.all():
                    if not es.is_completed or es.is_warmup:
                        continue
                    w = float(es.weight_kg)
                    r = es.reps
                    est_1rm = round(w * (1 + r / 30.0), 1) if r > 0 and w > 0 else w
                    existing = pr_map.get(w_ex.exercise_id)
                    if not existing or w > existing["max_weight_kg"] or est_1rm > existing["estimated_1rm"]:
                        pr_map[w_ex.exercise_id] = {
                            "exercise_id": w_ex.exercise_id,
                            "exercise_name": w_ex.exercise.name,
                            "category": w_ex.exercise.category,
                            "max_weight_kg": max(w, existing["max_weight_kg"] if existing else 0.0),
                            "reps": r,
                            "estimated_1rm": max(est_1rm, existing["estimated_1rm"] if existing else 0.0),
                            "achieved_at": s.started_at.date().isoformat(),
                        }

        weekly_volume = [
            {"week": wk, "volume_kg": round(data["volume_kg"], 1), "sessions": data["sessions"]}
            for wk, data in sorted(weekly_map.items())
        ]

        muscle_frequency = [
            {"category": cat, "count": cnt}
            for cat, cnt in sorted(muscle_counts.items(), key=lambda x: -x[1])
        ]

        personal_records = sorted(
            pr_map.values(), key=lambda x: -x["estimated_1rm"]
        )[:10]

        # 3. Exercise-specific progression if requested
        exercise_progression = []
        exercise_id = request.query_params.get("exercise_id")
        if exercise_id:
            sets = (
                ExerciseSet.objects.filter(
                    workout_exercise__session__owner=request.user,
                    workout_exercise__session__status="completed",
                    workout_exercise__exercise_id=exercise_id,
                    is_completed=True,
                    is_warmup=False,
                )
                .select_related("workout_exercise__session")
                .order_by("workout_exercise__session__started_at")
            )
            by_date: dict[str, float] = {}
            for es in sets:
                dt = es.workout_exercise.session.started_at.date().isoformat()
                w = float(es.weight_kg)
                if dt not in by_date or w > by_date[dt]:
                    by_date[dt] = w
            exercise_progression = [
                {"date": dt, "max_weight_kg": w} for dt, w in sorted(by_date.items())
            ]

        # 4. Daily calorie & protein trend
        nutrition_rows = (
            MealItem.objects.filter(
                meal__owner=request.user,
                meal__date__gte=today - timedelta(days=14),
            )
            .values("meal__date")
            .annotate(calories=Sum("calories"), protein_g=Sum("protein_g"))
            .order_by("meal__date")
        )
        nutrition_series = [
            {
                "date": row["meal__date"].isoformat(),
                "calories": round(float(row["calories"] or 0), 1),
                "protein_g": round(float(row["protein_g"] or 0), 1),
            }
            for row in nutrition_rows
        ]

        return Response(
            {
                "days": days,
                "total_workouts": sessions.count(),
                "weight_series": weight_series,
                "weekly_volume": weekly_volume,
                "muscle_frequency": muscle_frequency,
                "personal_records": personal_records,
                "exercise_progression": exercise_progression,
                "nutrition_series": nutrition_series,
            },
            status=status.HTTP_200_OK,
        )
