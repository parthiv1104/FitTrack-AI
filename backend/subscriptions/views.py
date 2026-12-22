from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Subscription


PLANS = [
    {
        "tier": "free",
        "name": "Free",
        "price_monthly_inr": 0,
        "ai_daily_limit": 5,
        "features": [
            "Unlimited offline & cloud workout logging",
            "Full Indian & general nutrition tracking",
            "5 AI Coach requests per day",
        ],
    },
    {
        "tier": "pro",
        "name": "Pro",
        "price_monthly_inr": 299,
        "ai_daily_limit": 50,
        "features": [
            "Everything in Free",
            "50 AI Coach requests per day",
            "Advanced strength & body analytics",
            "Progress photo timeline",
        ],
    },
    {
        "tier": "premium",
        "name": "Premium",
        "price_monthly_inr": 599,
        "ai_daily_limit": 9999,
        "features": [
            "Everything in Pro",
            "Unlimited AI Coach & weekly reports",
            "Priority support & upcoming coach sync",
        ],
    },
]


class SubscriptionStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sub, _ = Subscription.objects.get_or_create(owner=request.user)
        sub.refresh_daily_counter_if_needed()
        return Response(
            {
                "tier": sub.tier,
                "status": sub.status,
                "ai_requests_today": sub.ai_requests_today,
                "ai_daily_limit": sub.daily_ai_limit(),
                "current_period_end": sub.current_period_end,
                "plans": PLANS,
                "billing_status": "Payment integration ready (verified provider required for checkout).",
            },
            status=status.HTTP_200_OK,
        )
