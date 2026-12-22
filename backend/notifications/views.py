from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import NotificationPreference


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    workout_reminder_hour = serializers.IntegerField(min_value=0, max_value=23, required=False)
    workout_reminder_minute = serializers.IntegerField(min_value=0, max_value=59, required=False)
    water_interval_hours = serializers.IntegerField(min_value=1, max_value=12, required=False)

    class Meta:
        model = NotificationPreference
        fields = [
            "workout_reminders_enabled",
            "workout_reminder_hour",
            "workout_reminder_minute",
            "water_reminders_enabled",
            "water_interval_hours",
            "expo_push_token",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]


class NotificationPreferenceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        pref, _ = NotificationPreference.objects.get_or_create(owner=request.user)
        return Response(NotificationPreferenceSerializer(pref).data, status=status.HTTP_200_OK)

    def patch(self, request):
        pref, _ = NotificationPreference.objects.get_or_create(owner=request.user)
        serializer = NotificationPreferenceSerializer(pref, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
