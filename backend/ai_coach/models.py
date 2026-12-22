from django.conf import settings
from django.db import models


class AIRecommendation(models.Model):
    class Kind(models.TextChoices):
        CHAT = "chat", "Chat"
        WORKOUT_ANALYSIS = "workout_analysis", "Workout Analysis"
        NUTRITION_GAP = "nutrition_gap", "Nutrition Gap"
        WEEKLY_REPORT = "weekly_report", "Weekly Report"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_recommendations"
    )
    kind = models.CharField(max_length=32, choices=Kind.choices, default=Kind.CHAT)
    prompt = models.TextField()
    response_text = models.TextField()
    structured_payload = models.JSONField(default=dict, blank=True)
    model_used = models.CharField(max_length=64, default="gemini-2.5-flash")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.owner.email} [{self.kind}] @ {self.created_at:%Y-%m-%d}"
