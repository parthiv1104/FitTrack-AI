from decimal import Decimal
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom manager using email as the unique identifier."""

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        normalized_email = self.normalize_email(email).lower()
        user = self.model(email=normalized_email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        if not extra_fields.get("is_staff"):
            raise ValueError("Superuser must have is_staff=True.")
        if not extra_fields.get("is_superuser"):
            raise ValueError("Superuser must have is_superuser=True.")
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """SaaS user account authenticated via email and password."""

    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=150, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    class Meta:
        ordering = ["-date_joined"]

    def __str__(self) -> str:
        return self.email


class UserProfile(models.Model):
    """Stores user biometrics, fitness goals, dietary preferences, and calculated targets."""

    class Gender(models.TextChoices):
        MALE = "male", "Male"
        FEMALE = "female", "Female"
        OTHER = "other", "Other"
        PREFER_NOT_TO_SAY = "prefer_not_to_say", "Prefer not to say"

    class Experience(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"

    class FitnessGoal(models.TextChoices):
        MUSCLE_GAIN = "muscle_gain", "Muscle gain"
        FAT_LOSS = "fat_loss", "Fat loss"
        BODY_RECOMPOSITION = "body_recomposition", "Body recomposition"
        STRENGTH_IMPROVEMENT = "strength_improvement", "Strength improvement"
        GENERAL_FITNESS = "general_fitness", "General fitness"

    class DietaryPreference(models.TextChoices):
        VEGETARIAN = "vegetarian", "Vegetarian"
        EGGETARIAN = "eggetarian", "Eggetarian"
        VEGAN = "vegan", "Vegan"
        NON_VEGETARIAN = "non_vegetarian", "Non-vegetarian"

    class ActivityLevel(models.TextChoices):
        SEDENTARY = "sedentary", "Sedentary"
        LIGHTLY_ACTIVE = "lightly_active", "Lightly active"
        MODERATELY_ACTIVE = "moderately_active", "Moderately active"
        VERY_ACTIVE = "very_active", "Very active"
        EXTRA_ACTIVE = "extra_active", "Extra active"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    age = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(13), MaxValueValidator(100)]
    )
    height_cm = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("100")), MaxValueValidator(Decimal("260"))],
    )
    current_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("25")), MaxValueValidator(Decimal("350"))],
    )
    target_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("25")), MaxValueValidator(Decimal("350"))],
    )
    gender = models.CharField(max_length=24, choices=Gender.choices, blank=True, default="")
    fitness_experience = models.CharField(
        max_length=20, choices=Experience.choices, default=Experience.BEGINNER
    )
    fitness_goal = models.CharField(
        max_length=32, choices=FitnessGoal.choices, default=FitnessGoal.GENERAL_FITNESS
    )
    training_frequency = models.PositiveSmallIntegerField(
        default=3, validators=[MinValueValidator(1), MaxValueValidator(7)]
    )
    dietary_preference = models.CharField(
        max_length=20, choices=DietaryPreference.choices, default=DietaryPreference.VEGETARIAN
    )
    activity_level = models.CharField(
        max_length=24, choices=ActivityLevel.choices, default=ActivityLevel.MODERATELY_ACTIVE
    )

    # Calculated or user-adjusted daily nutritional targets
    daily_calorie_target = models.PositiveIntegerField(default=2200)
    daily_protein_g = models.PositiveIntegerField(default=140)
    daily_carbs_g = models.PositiveIntegerField(default=240)
    daily_fat_g = models.PositiveIntegerField(default=70)
    daily_water_ml = models.PositiveIntegerField(default=3000)

    onboarding_completed = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Profile({self.user.email})"
