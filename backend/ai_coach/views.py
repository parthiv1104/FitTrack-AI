from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from subscriptions.models import Subscription

from .models import AIRecommendation
from .services import build_user_fitness_context, generate_coach_reply


class AIRecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIRecommendation
        fields = [
            "id",
            "kind",
            "prompt",
            "response_text",
            "structured_payload",
            "model_used",
            "created_at",
        ]


class AIChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        history = AIRecommendation.objects.filter(owner=request.user)[:30]
        subscription, _ = Subscription.objects.get_or_create(owner=request.user)
        subscription.refresh_daily_counter_if_needed()
        return Response(
            {
                "history": AIRecommendationSerializer(history, many=True).data,
                "usage": {
                    "tier": subscription.tier,
                    "used_today": subscription.ai_requests_today,
                    "daily_limit": subscription.daily_ai_limit(),
                },
                "context": build_user_fitness_context(request.user),
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        prompt = (request.data.get("prompt") or "").strip()
        kind = request.data.get("kind", AIRecommendation.Kind.CHAT)
        if not prompt:
            return Response(
                {"detail": "Please provide a prompt."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        subscription, _ = Subscription.objects.get_or_create(owner=request.user)
        if not subscription.can_use_ai():
            return Response(
                {
                    "detail": f"Daily AI limit ({subscription.daily_ai_limit()}) reached for your {subscription.tier} plan. Upgrade to continue."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        try:
            text, structured, model_used = generate_coach_reply(request.user, prompt)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            return Response(
                {"detail": f"AI service error: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        subscription.record_ai_usage()
        record = AIRecommendation.objects.create(
            owner=request.user,
            kind=kind,
            prompt=prompt,
            response_text=text,
            structured_payload=structured,
            model_used=model_used,
        )
        return Response(
            {
                "recommendation": AIRecommendationSerializer(record).data,
                "usage": {
                    "tier": subscription.tier,
                    "used_today": subscription.ai_requests_today,
                    "daily_limit": subscription.daily_ai_limit(),
                },
            },
            status=status.HTTP_201_CREATED,
        )
