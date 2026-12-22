from django.conf import settings
from django.db import models
from django.utils import timezone


class BodyMetric(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="body_metrics"
    )
    recorded_at = models.DateField(default=timezone.localdate, db_index=True)
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    body_fat_pct = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    chest_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    arms_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    waist_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    thighs_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    hips_cm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    notes = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-recorded_at", "-created_at"]

    def __str__(self) -> str:
        return f"{self.owner.email} - {self.weight_kg}kg ({self.recorded_at})"


def progress_photo_path(instance, filename: str) -> str:
    return f"progress_photos/user_{instance.owner_id}/{filename}"


class ProgressPhoto(models.Model):
    class Pose(models.TextChoices):
        FRONT = "front", "Front"
        SIDE = "side", "Side"
        BACK = "back", "Back"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progress_photos"
    )
    image = models.ImageField(upload_to=progress_photo_path)
    pose = models.CharField(max_length=16, choices=Pose.choices, default=Pose.FRONT)
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    taken_at = models.DateField(default=timezone.localdate, db_index=True)
    notes = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-taken_at", "-created_at"]
