from django.conf import settings
from django.db.models import Sum
from django.utils import timezone

from accounts.models import UserProfile
from nutrition.models import MealItem
from workouts.models import WorkoutSession


SYSTEM_INSTRUCTION = (
    "You are FitTrack AI Coach, a knowledgeable strength and nutrition assistant. "
    "Use ONLY the validated user profile, workout history, and nutrition numbers provided in the context. "
    "Do not invent nutrition values or claim to be a medical professional. "
    "Give practical, encouraging, concise, structured advice."
)


def build_user_fitness_context(user) -> dict:
    profile, _ = UserProfile.objects.get_or_create(user=user)
    recent_sessions = WorkoutSession.objects.filter(
        owner=user, status="completed"
    ).order_by("-started_at")[:5]

    today = timezone.localdate()
    today_macros = MealItem.objects.filter(meal__owner=user, meal__date=today).aggregate(
        calories=Sum("calories"),
        protein=Sum("protein_g"),
        carbs=Sum("carbs_g"),
        fat=Sum("fat_g"),
    )

    return {
        "goal": profile.fitness_goal,
        "experience": profile.fitness_experience,
        "dietary_preference": profile.dietary_preference,
        "training_frequency_per_week": profile.training_frequency,
        "targets": {
            "calories": profile.daily_calorie_target,
            "protein_g": profile.daily_protein_g,
            "carbs_g": profile.daily_carbs_g,
            "fat_g": profile.daily_fat_g,
        },
        "today_consumed": {
            "calories": round(float(today_macros["calories"] or 0), 1),
            "protein_g": round(float(today_macros["protein"] or 0), 1),
            "carbs_g": round(float(today_macros["carbs"] or 0), 1),
            "fat_g": round(float(today_macros["fat"] or 0), 1),
        },
        "recent_workouts": [
            {
                "title": s.title,
                "date": s.started_at.date().isoformat(),
                "total_sets": s.total_sets,
                "total_volume_kg": float(s.total_volume_kg),
            }
            for s in recent_sessions
        ],
    }


def generate_coach_reply(user, prompt: str) -> tuple[str, dict, str]:
    """
    Calls Google Gemini on the backend with validated user context.
    Returns (response_text, structured_payload, model_used).
    """
    context = build_user_fitness_context(user)
    api_key = getattr(settings, "GEMINI_API_KEY", "").strip()

    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured on the backend. Add GEMINI_API_KEY to backend/.env to enable live Gemini AI coaching."
        )

    from google import genai

    client = genai.Client(api_key=api_key)
    model_name = "gemini-2.5-flash"

    full_prompt = (
        f"{SYSTEM_INSTRUCTION}\n\n"
        f"Validated User Context (JSON):\n{context}\n\n"
        f"User Question:\n{prompt}\n\n"
        "Respond clearly with actionable bullet points. Remind the user this is fitness guidance, not medical advice, when relevant."
    )

    response = client.models.generate_content(model=model_name, contents=full_prompt)
    text = (response.text or "").strip()
    return text, {"context_snapshot": context}, model_name
