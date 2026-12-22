from django.conf import settings
from django.db import models


class NotificationPreference(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notification_pref"
    )
    workout_reminders_enabled = models.BooleanField(default=True)
    workout_reminder_hour = models.PositiveSmallIntegerField(default=18)
    workout_reminder_minute = models.PositiveSmallIntegerField(default=0)
    water_reminders_enabled = models.BooleanField(default=True)
    water_interval_hours = models.PositiveSmallIntegerField(default=2)
    expo_push_token = models.CharField(max_length=255, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Notifications({self.owner.email})"
