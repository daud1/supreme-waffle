from django.contrib import admin
from django.http import HttpResponse
from django.urls import include, path


def serve_index(request):
    from django.conf import settings

    with open(settings.FRONTEND_BUILD_DIR / "index.html", "r") as f:
        return HttpResponse(f.read(), content_type="text/html")


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("trips.urls")),
    path("", serve_index),
]
