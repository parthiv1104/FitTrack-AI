from rest_framework import serializers

from .models import BodyMetric, ProgressPhoto


class BodyMetricSerializer(serializers.ModelSerializer):
    class Meta:
        model = BodyMetric
        fields = [
            "id",
            "recorded_at",
            "weight_kg",
            "body_fat_pct",
            "chest_cm",
            "arms_cm",
            "waist_cm",
            "thighs_cm",
            "hips_cm",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class ProgressPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProgressPhoto
        fields = ["id", "image", "pose", "weight_kg", "taken_at", "notes", "created_at"]
        read_only_fields = ["id", "created_at"]
