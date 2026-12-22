from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User, UserProfile
from nutrition.models import FoodItem


class NutritionAndAnalyticsApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="foodie@fittrack.ai", password="StrongPassword123!", full_name="Foodie"
        )
        UserProfile.objects.create(
            user=self.user,
            daily_calorie_target=2200,
            daily_protein_g=140,
            daily_carbs_g=240,
            daily_fat_g=70,
            daily_water_ml=3000,
            onboarding_completed=True,
        )
        self.client.force_authenticate(user=self.user)

    def test_foods_meal_water_and_dashboard(self):
        foods_resp = self.client.get(reverse("food-list-create"))
        self.assertEqual(foods_resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(foods_resp.data), 15)

        paneer = FoodItem.objects.get(name__icontains="Paneer")

        meal_resp = self.client.post(
            reverse("meal-list-create"),
            {
                "category": "lunch",
                "items": [{"food_item_id": paneer.id, "servings": 1.5}],
            },
            format="json",
        )
        self.assertEqual(meal_resp.status_code, status.HTTP_201_CREATED)

        water_resp = self.client.post(
            reverse("water-list-create"), {"amount_ml": 500}, format="json"
        )
        self.assertEqual(water_resp.status_code, status.HTTP_201_CREATED)

        dash_resp = self.client.get(reverse("nutrition-dashboard"))
        self.assertEqual(dash_resp.status_code, status.HTTP_200_OK)
        self.assertAlmostEqual(dash_resp.data["consumed"]["calories"], float(paneer.calories) * 1.5, places=1)
        self.assertEqual(dash_resp.data["consumed"]["water_ml"], 500)
        self.assertEqual(dash_resp.data["remaining"]["water_ml"], 2500)

    def test_body_metric_and_analytics_summary(self):
        m_resp = self.client.post(
            reverse("body-metric-list"), {"weight_kg": 72.5, "waist_cm": 81.0}, format="json"
        )
        self.assertEqual(m_resp.status_code, status.HTTP_201_CREATED)

        summary_resp = self.client.get(reverse("analytics-summary"))
        self.assertEqual(summary_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(summary_resp.data["weight_series"]), 1)
        self.assertEqual(summary_resp.data["weight_series"][0]["weight_kg"], 72.5)
