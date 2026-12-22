from rest_framework import serializers

from .models import Exercise


class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = [
            "id",
            "name",
            "category",
            "target_muscle_group",
            "secondary_muscles",
            "equipment",
            "difficulty",
            "exercise_type",
            "instructions",
            "media_url",
            "is_custom",
        ]
        read_only_fields = ["id", "is_custom"]
