from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, UserProfile
from .services import calculate_nutritional_targets


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "age",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "gender",
            "fitness_experience",
            "fitness_goal",
            "training_frequency",
            "dietary_preference",
            "activity_level",
            "daily_calorie_target",
            "daily_protein_g",
            "daily_carbs_g",
            "daily_fat_g",
            "daily_water_ml",
            "onboarding_completed",
            "updated_at",
        ]
        read_only_fields = ["updated_at", "onboarding_completed"]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "date_joined", "profile"]
        read_only_fields = ["id", "email", "date_joined", "profile"]


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"].strip(),
        )
        UserProfile.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        password = attrs["password"]
        user = authenticate(username=email, password=password)
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account is disabled.")
        attrs["user"] = user
        return attrs


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()

    def save(self, **kwargs):
        token = RefreshToken(self.validated_data["refresh"])
        token.blacklist()


class OnboardingSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False)
    age = serializers.IntegerField(min_value=13, max_value=100)
    height_cm = serializers.FloatField(min_value=100, max_value=260)
    current_weight_kg = serializers.FloatField(min_value=25, max_value=350)
    target_weight_kg = serializers.FloatField(min_value=25, max_value=350)
    gender = serializers.ChoiceField(
        choices=UserProfile.Gender.choices, required=False, allow_blank=True, default=""
    )
    fitness_experience = serializers.ChoiceField(choices=UserProfile.Experience.choices)
    fitness_goal = serializers.ChoiceField(choices=UserProfile.FitnessGoal.choices)
    training_frequency = serializers.IntegerField(min_value=1, max_value=7)
    dietary_preference = serializers.ChoiceField(choices=UserProfile.DietaryPreference.choices)
    activity_level = serializers.ChoiceField(choices=UserProfile.ActivityLevel.choices)

    # Optional manual overrides
    daily_calorie_target = serializers.IntegerField(min_value=1000, max_value=8000, required=False)
    daily_protein_g = serializers.IntegerField(min_value=30, max_value=500, required=False)
    daily_carbs_g = serializers.IntegerField(min_value=20, max_value=1000, required=False)
    daily_fat_g = serializers.IntegerField(min_value=20, max_value=300, required=False)
    daily_water_ml = serializers.IntegerField(min_value=1000, max_value=10000, required=False)

    def update(self, instance: UserProfile, validated_data):
        user = instance.user
        if "full_name" in validated_data:
            user.full_name = validated_data.pop("full_name").strip()
            user.save(update_fields=["full_name"])

        targets = calculate_nutritional_targets(
            age=validated_data["age"],
            height_cm=validated_data["height_cm"],
            weight_kg=validated_data["current_weight_kg"],
            gender=validated_data.get("gender", ""),
            activity_level=validated_data["activity_level"],
            fitness_goal=validated_data["fitness_goal"],
        )

        for field in (
            "age",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "gender",
            "fitness_experience",
            "fitness_goal",
            "training_frequency",
            "dietary_preference",
            "activity_level",
        ):
            setattr(instance, field, validated_data[field])

        instance.daily_calorie_target = validated_data.get(
            "daily_calorie_target", targets.daily_calorie_target
        )
        instance.daily_protein_g = validated_data.get("daily_protein_g", targets.daily_protein_g)
        instance.daily_carbs_g = validated_data.get("daily_carbs_g", targets.daily_carbs_g)
        instance.daily_fat_g = validated_data.get("daily_fat_g", targets.daily_fat_g)
        instance.daily_water_ml = validated_data.get("daily_water_ml", targets.daily_water_ml)
        instance.onboarding_completed = True
        instance.save()
        return instance


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()
