from django.contrib import admin

from ai_coach.models import AIRecommendation
from analytics.models import BodyMetric, ProgressPhoto
from notifications.models import NotificationPreference
from subscriptions.models import Subscription


@admin.register(BodyMetric)
class BodyMetricAdmin(admin.ModelAdmin):
    list_display = ["owner", "weight_kg", "waist_cm", "recorded_at"]
    list_filter = ["recorded_at"]


@admin.register(ProgressPhoto)
class ProgressPhotoAdmin(admin.ModelAdmin):
    list_display = ["owner", "pose", "weight_kg", "taken_at"]
    list_filter = ["pose", "taken_at"]


@admin.register(AIRecommendation)
class AIRecommendationAdmin(admin.ModelAdmin):
    list_display = ["owner", "kind", "model_used", "created_at"]
    list_filter = ["kind", "model_used"]


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ["owner", "tier", "status", "ai_requests_today", "updated_at"]
    list_filter = ["tier", "status"]


admin.site.register(NotificationPreference)
