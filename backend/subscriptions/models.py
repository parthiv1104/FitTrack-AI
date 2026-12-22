from django.conf import settings
from django.db import models
from django.utils import timezone


class Subscription(models.Model):
    class Tier(models.TextChoices):
        FREE = "free", "Free"
        PRO = "pro", "Pro"
        PREMIUM = "premium", "Premium"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        TRIALING = "trialing", "Trialing"
        CANCELED = "canceled", "Canceled"
        EXPIRED = "expired", "Expired"

    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscription"
    )
    tier = models.CharField(max_length=16, choices=Tier.choices, default=Tier.FREE)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    ai_requests_today = models.PositiveIntegerField(default=0)
    ai_usage_reset_date = models.DateField(default=timezone.localdate)
    current_period_end = models.DateTimeField(null=True, blank=True)
    provider = models.CharField(max_length=32, blank=True, default="")
    provider_subscription_id = models.CharField(max_length=128, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    DAILY_AI_LIMITS = {
        Tier.FREE: 5,
        Tier.PRO: 50,
        Tier.PREMIUM: 9999,
    }

    def daily_ai_limit(self) -> int:
        return self.DAILY_AI_LIMITS.get(self.tier, 5)

    def refresh_daily_counter_if_needed(self) -> None:
        today = timezone.localdate()
        if self.ai_usage_reset_date != today:
            self.ai_usage_reset_date = today
            self.ai_requests_today = 0
            self.save(update_fields=["ai_usage_reset_date", "ai_requests_today"])

    def can_use_ai(self) -> bool:
        self.refresh_daily_counter_if_needed()
        if self.status not in (self.Status.ACTIVE, self.Status.TRIALING):
            return False
        return self.ai_requests_today < self.daily_ai_limit()

    def record_ai_usage(self) -> None:
        self.refresh_daily_counter_if_needed()
        self.ai_requests_today += 1
        self.save(update_fields=["ai_requests_today"])

    def __str__(self) -> str:
        return f"{self.owner.email} ({self.tier} - {self.status})"
