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

# Serve React static files for SPA routing
# Serve index.html for root
urlpatterns += [
    re_path(
        r"^$",
        lambda request: serve(request, "index.html", document_root=settings.FRONTEND_BUILD_DIR),
    ),
]

# Serve assets from the frontend build
urlpatterns += [
    re_path(
        r"^(?:assets|static)/(?P<path>.*)$", serve, {"document_root": settings.FRONTEND_BUILD_DIR}
    ),
]

# Serve React app for all other routes (SPA support) - must be last
urlpatterns += [
    re_path(
        r"^(?P<path>.*)$",
        lambda request, path: serve(
            request, "index.html", document_root=settings.FRONTEND_BUILD_DIR
        ),
    ),
]

# Add static file serving in development
if settings.DEBUG:
    from django.conf.urls.static import static

    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
