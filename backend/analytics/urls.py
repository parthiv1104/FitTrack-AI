from django.urls import path

from .views import (
    AnalyticsSummaryView,
    BodyMetricDeleteView,
    BodyMetricListCreateView,
    ProgressPhotoDeleteView,
    ProgressPhotoImageView,
    ProgressPhotoListCreateView,
)

urlpatterns = [
    path("summary/", AnalyticsSummaryView.as_view(), name="analytics-summary"),
    path("body-metrics/", BodyMetricListCreateView.as_view(), name="body-metric-list"),
    path("body-metrics/<int:pk>/", BodyMetricDeleteView.as_view(), name="body-metric-delete"),
    path("progress-photos/", ProgressPhotoListCreateView.as_view(), name="progress-photo-list"),
    path(
        "progress-photos/<int:pk>/",
        ProgressPhotoDeleteView.as_view(),
        name="progress-photo-delete",
    ),
    path(
        "progress-photos/<int:pk>/image/",
        ProgressPhotoImageView.as_view(),
        name="progress-photo-image",
    ),
]
