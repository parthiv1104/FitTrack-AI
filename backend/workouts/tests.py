import uuid
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from exercises.models import Exercise


class WorkoutAndExerciseApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="lifter@fittrack.ai", password="StrongPassword123!", full_name="Lifter"
        )
        self.other_user = User.objects.create_user(
            email="other@fittrack.ai", password="StrongPassword123!", full_name="Other"
        )
        self.client.force_authenticate(user=self.user)

    def test_exercise_seed_and_previous_performance(self):
        resp = self.client.get(reverse("exercise-list-create"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(resp.data), 15)

        bench = Exercise.objects.get(name="Barbell Bench Press")

        # Sync a completed workout session idempotently
        client_uuid = str(uuid.uuid4())
        payload = {
            "title": "Push Day A",
            "status": "completed",
            "started_at": timezone.now().isoformat(),
            "duration_seconds": 2700,
            "client_uuid": client_uuid,
            "workout_exercises": [
                {
                    "exercise_id": bench.id,
                    "order": 0,
                    "sets": [
                        {"set_number": 1, "weight_kg": 20, "reps": 12, "is_completed": True},
                        {"set_number": 2, "weight_kg": 25, "reps": 8, "is_completed": True},
                    ],
                }
            ],
        }
        sync1 = self.client.post(reverse("workout-session-sync"), payload, format="json")
        self.assertEqual(sync1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(sync1.data["total_sets"], 2)
        self.assertEqual(float(sync1.data["total_volume_kg"]), 20 * 12 + 25 * 8)

        # Duplicate sync with same client_uuid returns existing 200 OK without duplicating
        sync2 = self.client.post(reverse("workout-session-sync"), payload, format="json")
        self.assertEqual(sync2.status_code, status.HTTP_200_OK)
        self.assertEqual(sync1.data["id"], sync2.data["id"])

        # Previous performance returns completed sets
        prev_resp = self.client.get(
            reverse("exercise-previous-performance", kwargs={"pk": bench.id})
        )
        self.assertEqual(prev_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(prev_resp.data["previous_session"]["sets"]), 2)

        # Owner isolation: other_user cannot see lifter's sessions
        self.client.force_authenticate(user=self.other_user)
        other_sessions = self.client.get(reverse("workout-session-list"))
        self.assertEqual(other_sessions.status_code, status.HTTP_200_OK)
        self.assertEqual(other_sessions.data["count"], 0)
