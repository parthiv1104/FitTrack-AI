from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "fittrack-ai-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/exercises/", include("exercises.urls")),
    path("api/v1/workouts/", include("workouts.urls")),
    path("api/v1/nutrition/", include("nutrition.urls")),
    path("api/v1/analytics/", include("analytics.urls")),
    path("api/v1/ai-coach/", include("ai_coach.urls")),
    path("api/v1/subscriptions/", include("subscriptions.urls")),
    path("api/v1/notifications/", include("notifications.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
