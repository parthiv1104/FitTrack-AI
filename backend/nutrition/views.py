from decimal import Decimal
from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserProfile

from .models import FoodItem, Meal, MealItem, WaterLog
from .seed import ensure_default_foods
from .serializers import FoodItemSerializer, MealSerializer, WaterLogSerializer


class FoodItemListCreateView(generics.ListCreateAPIView):
    serializer_class = FoodItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        if not FoodItem.objects.filter(is_custom=False).exists():
            ensure_default_foods()

        qs = FoodItem.objects.filter(Q(is_custom=False) | Q(owner=self.request.user))
        search = self.request.query_params.get("q")
        veg_only = self.request.query_params.get("veg")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(brand__icontains=search))
        if veg_only == "true":
            qs = qs.filter(is_vegetarian=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user, is_custom=True)


class MealListCreateView(generics.ListCreateAPIView):
    serializer_class = MealSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        date_str = self.request.query_params.get("date")
        qs = Meal.objects.filter(owner=self.request.user).prefetch_related("items__food_item")
        if date_str:
            qs = qs.filter(date=date_str)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class MealDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = MealSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Meal.objects.filter(owner=self.request.user).prefetch_related("items__food_item")


class WaterLogCreateListView(generics.ListCreateAPIView):
    serializer_class = WaterLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        date_str = self.request.query_params.get("date")
        qs = WaterLog.objects.filter(owner=self.request.user)
        if date_str:
            qs = qs.filter(date=date_str)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class DailyNutritionDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_str = request.query_params.get("date")
        target_date = timezone.localdate()
        if date_str:
            try:
                target_date = timezone.datetime.fromisoformat(date_str).date()
            except ValueError:
                return Response(
                    {"detail": "Invalid date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        meals = Meal.objects.filter(owner=request.user, date=target_date).prefetch_related(
            "items__food_item"
        )

        agg = MealItem.objects.filter(meal__owner=request.user, meal__date=target_date).aggregate(
            calories=Sum("calories"),
            protein=Sum("protein_g"),
            carbs=Sum("carbs_g"),
            fat=Sum("fat_g"),
        )
        water_total = (
            WaterLog.objects.filter(owner=request.user, date=target_date).aggregate(
                total=Sum("amount_ml")
            )["total"]
            or 0
        )

        cal_consumed = float(agg["calories"] or Decimal("0"))
        prot_consumed = float(agg["protein"] or Decimal("0"))
        carbs_consumed = float(agg["carbs"] or Decimal("0"))
        fat_consumed = float(agg["fat"] or Decimal("0"))

        return Response(
            {
                "date": target_date.isoformat(),
                "targets": {
                    "calories": profile.daily_calorie_target,
                    "protein_g": profile.daily_protein_g,
                    "carbs_g": profile.daily_carbs_g,
                    "fat_g": profile.daily_fat_g,
                    "water_ml": profile.daily_water_ml,
                },
                "consumed": {
                    "calories": round(cal_consumed, 1),
                    "protein_g": round(prot_consumed, 1),
                    "carbs_g": round(carbs_consumed, 1),
                    "fat_g": round(fat_consumed, 1),
                    "water_ml": water_total,
                },
                "remaining": {
                    "calories": max(0, round(profile.daily_calorie_target - cal_consumed, 1)),
                    "protein_g": max(0, round(profile.daily_protein_g - prot_consumed, 1)),
                    "carbs_g": max(0, round(profile.daily_carbs_g - carbs_consumed, 1)),
                    "fat_g": max(0, round(profile.daily_fat_g - fat_consumed, 1)),
                    "water_ml": max(0, profile.daily_water_ml - water_total),
                },
                "meals": MealSerializer(meals, many=True).data,
            },
            status=status.HTTP_200_OK,
        )
