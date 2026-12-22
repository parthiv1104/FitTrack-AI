from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import WorkoutPlan, WorkoutSession
from .serializers import WorkoutPlanSerializer, WorkoutSessionSerializer


class WorkoutPlanListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkoutPlanSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return WorkoutPlan.objects.filter(owner=self.request.user).prefetch_related(
            "schedules__planned_exercises__exercise"
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class WorkoutPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkoutPlanSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WorkoutPlan.objects.filter(owner=self.request.user).prefetch_related(
            "schedules__planned_exercises__exercise"
        )


class WorkoutSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkoutSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WorkoutSession.objects.filter(owner=self.request.user).prefetch_related(
            "workout_exercises__exercise",
            "workout_exercises__sets",
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class WorkoutSessionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkoutSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WorkoutSession.objects.filter(owner=self.request.user).prefetch_related(
            "workout_exercises__exercise",
            "workout_exercises__sets",
        )


class WorkoutSessionSyncView(APIView):
    """Idempotent offline-to-cloud sync using client_uuid."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        client_uuid = request.data.get("client_uuid")
        if client_uuid:
            existing = WorkoutSession.objects.filter(
                owner=request.user, client_uuid=client_uuid
            ).first()
            if existing:
                return Response(
                    WorkoutSessionSerializer(existing).data,
                    status=status.HTTP_200_OK,
                )

        serializer = WorkoutSessionSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        session = serializer.save(owner=request.user)
        return Response(WorkoutSessionSerializer(session).data, status=status.HTTP_201_CREATED)
