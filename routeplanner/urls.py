"""
URL configuration for routeplanner project.
"""

from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("trips.urls")),
]

urlpatterns += [
    re_path(
        r"^$",
        lambda request: serve(request, "index.html", document_root=settings.FRONTEND_BUILD_DIR),
    ),
]

urlpatterns += [
    re_path(
        r"^(?:assets|static)/(?P<path>.*)$", serve, {"document_root": settings.FRONTEND_BUILD_DIR}
    ),
]

urlpatterns += [
    re_path(
        r"^(?P<path>.*)$",
        lambda request, path: serve(
            request, "index.html", document_root=settings.FRONTEND_BUILD_DIR
        ),
    ),
]

if settings.DEBUG:
    from django.conf.urls.static import static

    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
