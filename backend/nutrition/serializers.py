from rest_framework import serializers

from .models import FoodItem, Meal, MealItem, WaterLog


class FoodItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodItem
        fields = [
            "id",
            "name",
            "brand",
            "serving_description",
            "serving_grams",
            "calories",
            "protein_g",
            "carbs_g",
            "fat_g",
            "fiber_g",
            "is_vegetarian",
            "is_custom",
        ]
        read_only_fields = ["id", "is_custom"]


class MealItemSerializer(serializers.ModelSerializer):
    food_detail = FoodItemSerializer(source="food_item", read_only=True)
    food_item_id = serializers.PrimaryKeyRelatedField(
        source="food_item", queryset=FoodItem.objects.all(), write_only=True
    )

    def validate(self, attrs):
        food = attrs.get("food_item")
        request = self.context.get("request")
        if food and food.is_custom and request and food.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this custom food.")
        return attrs

    class Meta:
        model = MealItem
        fields = [
            "id",
            "food_item_id",
            "food_detail",
            "servings",
            "calories",
            "protein_g",
            "carbs_g",
            "fat_g",
        ]
        read_only_fields = ["id", "calories", "protein_g", "carbs_g", "fat_g"]


class MealSerializer(serializers.ModelSerializer):
    items = MealItemSerializer(many=True)

    class Meta:
        model = Meal
        fields = ["id", "date", "category", "notes", "items", "created_at"]
        read_only_fields = ["id", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        meal = Meal.objects.create(**validated_data)
        for item_data in items_data:
            MealItem.objects.create(meal=meal, **item_data)
        return meal


class WaterLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterLog
        fields = ["id", "date", "amount_ml", "logged_at"]
        read_only_fields = ["id", "logged_at"]
