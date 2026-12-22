from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from accounts.services import calculate_nutritional_targets


class NutritionTargetServiceTests(APITestCase):
    def test_muscle_gain_targets_for_male(self):
        targets = calculate_nutritional_targets(
            age=26,
            height_cm=178,
            weight_kg=72,
            gender="male",
            activity_level="moderately_active",
            fitness_goal="muscle_gain",
        )
        self.assertGreater(targets.daily_calorie_target, targets.tdee)
        self.assertEqual(targets.daily_protein_g, 144)
        self.assertGreaterEqual(targets.daily_water_ml, 2500)


class AuthApiTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("auth-register")
        self.login_url = reverse("auth-login")
        self.me_url = reverse("auth-me")
        self.onboarding_url = reverse("auth-onboarding")
        self.logout_url = reverse("auth-logout")

    def test_register_login_onboarding_and_logout_flow(self):
        # Register
        reg_resp = self.client.post(
            self.register_url,
            {
                "email": "Athlete@FitTrack.ai",
                "full_name": "Aarav Sharma",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", reg_resp.data)
        self.assertIn("refresh", reg_resp.data)
        self.assertEqual(reg_resp.data["user"]["email"], "athlete@fittrack.ai")
        self.assertFalse(reg_resp.data["user"]["profile"]["onboarding_completed"])

        # Login
        login_resp = self.client.post(
            self.login_url,
            {"email": "athlete@fittrack.ai", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        access_token = login_resp.data["access"]
        refresh_token = login_resp.data["refresh"]

        # Unauthenticated /me/ is rejected
        unauth_resp = self.client.get(self.me_url)
        self.assertEqual(unauth_resp.status_code, status.HTTP_401_UNAUTHORIZED)

        # Authenticated /me/ works
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        me_resp = self.client.get(self.me_url)
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(me_resp.data["full_name"], "Aarav Sharma")

        # Onboarding updates profile and calculates nutrition targets
        onb_resp = self.client.post(
            self.onboarding_url,
            {
                "age": 25,
                "height_cm": 176,
                "current_weight_kg": 70,
                "target_weight_kg": 75,
                "gender": "male",
                "fitness_experience": "intermediate",
                "fitness_goal": "muscle_gain",
                "training_frequency": 5,
                "dietary_preference": "vegetarian",
                "activity_level": "moderately_active",
            },
            format="json",
        )
        self.assertEqual(onb_resp.status_code, status.HTTP_200_OK)
        profile = onb_resp.data["profile"]
        self.assertTrue(profile["onboarding_completed"])
        self.assertEqual(profile["dietary_preference"], "vegetarian")
        self.assertGreater(profile["daily_calorie_target"], 2400)
        self.assertEqual(profile["daily_protein_g"], 140)

        # Logout blacklists refresh token
        logout_resp = self.client.post(
            self.logout_url, {"refresh": refresh_token}, format="json"
        )
        self.assertEqual(logout_resp.status_code, status.HTTP_200_OK)

        # Verify user exists in DB
        self.assertTrue(User.objects.filter(email="athlete@fittrack.ai").exists())
