from django.urls import path

from . import views

urlpatterns = [
    path("trip-planner/", views.trip_planner, name="trip_planner"),
    path("health/", views.health_check, name="health_check"),
]
