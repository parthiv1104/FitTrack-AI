from django.urls import path

from .views import SubscriptionStatusView

urlpatterns = [
    path("me/", SubscriptionStatusView.as_view(), name="subscription-me"),
]
