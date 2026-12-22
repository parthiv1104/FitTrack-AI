from decimal import Decimal
from django.db import transaction
from rest_framework import serializers

from exercises.models import Exercise
from exercises.serializers import ExerciseSerializer

from .models import (
    ExerciseSet,
    PlannedExercise,
    WorkoutExercise,
    WorkoutPlan,
    WorkoutSchedule,
    WorkoutSession,
)


class PlannedExerciseSerializer(serializers.ModelSerializer):
    exercise_detail = ExerciseSerializer(source="exercise", read_only=True)
    exercise_id = serializers.PrimaryKeyRelatedField(
        source="exercise", queryset=Exercise.objects.all(), write_only=True
    )

    def validate_exercise_id(self, exercise):
        request = self.context.get("request")
        if exercise.is_custom and request and exercise.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this custom exercise.")
        return exercise

    class Meta:
        model = PlannedExercise
        fields = [
            "id",
            "exercise_id",
            "exercise_detail",
            "order",
            "target_sets",
            "target_reps",
            "rest_seconds",
        ]


class WorkoutScheduleSerializer(serializers.ModelSerializer):
    planned_exercises = PlannedExerciseSerializer(many=True, required=False)
    day_label = serializers.CharField(source="get_day_of_week_display", read_only=True)

    class Meta:
        model = WorkoutSchedule
        fields = ["id", "day_of_week", "day_label", "title", "planned_exercises"]


class WorkoutPlanSerializer(serializers.ModelSerializer):
    schedules = WorkoutScheduleSerializer(many=True, required=False)

    class Meta:
        model = WorkoutPlan
        fields = [
            "id",
            "name",
            "split_type",
            "description",
            "is_active",
            "schedules",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def _save_schedules(self, plan: WorkoutPlan, schedules_data: list):
        plan.schedules.all().delete()
        for sched_data in schedules_data:
            planned_items = sched_data.pop("planned_exercises", [])
            schedule = WorkoutSchedule.objects.create(plan=plan, **sched_data)
            for idx, item in enumerate(planned_items):
                PlannedExercise.objects.create(
                    schedule=schedule,
                    exercise=item["exercise"],
                    order=item.get("order", idx),
                    target_sets=item.get("target_sets", 3),
                    target_reps=item.get("target_reps", "8-12"),
                    rest_seconds=item.get("rest_seconds", 90),
                )

    @transaction.atomic
    def create(self, validated_data):
        schedules_data = validated_data.pop("schedules", [])
        plan = WorkoutPlan.objects.create(**validated_data)
        self._save_schedules(plan, schedules_data)
        return plan

    @transaction.atomic
    def update(self, instance, validated_data):
        schedules_data = validated_data.pop("schedules", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if schedules_data is not None:
            self._save_schedules(instance, schedules_data)
        return instance


class ExerciseSetSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExerciseSet
        fields = [
            "id",
            "set_number",
            "weight_kg",
            "reps",
            "duration_seconds",
            "is_completed",
            "is_warmup",
        ]


class WorkoutExerciseSerializer(serializers.ModelSerializer):
    exercise_detail = ExerciseSerializer(source="exercise", read_only=True)
    exercise_id = serializers.PrimaryKeyRelatedField(
        source="exercise", queryset=Exercise.objects.all()
    )
    sets = ExerciseSetSerializer(many=True)

    class Meta:
        model = WorkoutExercise
        fields = ["id", "exercise_id", "exercise_detail", "order", "notes", "sets"]


class WorkoutSessionSerializer(serializers.ModelSerializer):
    workout_exercises = WorkoutExerciseSerializer(many=True)

    class Meta:
        model = WorkoutSession
        fields = [
            "id",
            "plan",
            "title",
            "status",
            "started_at",
            "completed_at",
            "duration_seconds",
            "total_volume_kg",
            "total_sets",
            "notes",
            "client_uuid",
            "workout_exercises",
            "created_at",
        ]
        read_only_fields = ["id", "total_volume_kg", "total_sets", "created_at"]

    def validate_plan(self, plan):
        request = self.context.get("request")
        if plan and request and plan.owner_id != request.user.id:
            raise serializers.ValidationError("You do not own this workout plan.")
        return plan

    def _compute_totals_and_save(self, session: WorkoutSession, exercises_data: list):
        session.workout_exercises.all().delete()
        total_volume = Decimal("0")
        total_sets = 0

        for idx, ex_data in enumerate(exercises_data):
            sets_data = ex_data.pop("sets", [])
            w_ex = WorkoutExercise.objects.create(
                session=session,
                exercise=ex_data["exercise"],
                order=ex_data.get("order", idx),
                notes=ex_data.get("notes", ""),
            )
            for s_idx, s_data in enumerate(sets_data, start=1):
                es = ExerciseSet.objects.create(
                    workout_exercise=w_ex,
                    set_number=s_data.get("set_number", s_idx),
                    weight_kg=s_data.get("weight_kg", 0),
                    reps=s_data.get("reps", 0),
                    duration_seconds=s_data.get("duration_seconds", 0),
                    is_completed=s_data.get("is_completed", False),
                    is_warmup=s_data.get("is_warmup", False),
                )
                if es.is_completed and not es.is_warmup:
                    total_sets += 1
                    total_volume += Decimal(es.weight_kg) * Decimal(es.reps)

        session.total_sets = total_sets
        session.total_volume_kg = total_volume
        session.save(update_fields=["total_sets", "total_volume_kg"])

    @transaction.atomic
    def create(self, validated_data):
        exercises_data = validated_data.pop("workout_exercises", [])
        session = WorkoutSession.objects.create(**validated_data)
        self._compute_totals_and_save(session, exercises_data)
        return session

    @transaction.atomic
    def update(self, instance, validated_data):
        exercises_data = validated_data.pop("workout_exercises", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if exercises_data is not None:
            self._compute_totals_and_save(instance, exercises_data)
        return instance
