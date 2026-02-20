# Stage 1: React frontend
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build:prod

# Stage 2: Django backend
FROM python:3.13-slim AS backend

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DEBUG=0

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY pyproject.toml ./

RUN pip install --no-cache-dir \
    django>=6.0.2 \
    django-filter>=25.2 \
    djangorestframework>=3.16.1 \
    markdown>=3.10.2 \
    psycopg2-binary>=2.9.10 \
    openrouteservice>=2.3.3 \
    geojson>=3.2.0 \
    gunicorn>=23.0.0 \
    python-dotenv>=1.0.0 \
    requests>=2.32.0 \
    whitenoise>=6.8.0

COPY manage.py ./
COPY routeplanner/ ./routeplanner/
COPY trips/ ./trips/
COPY templates/ ./templates/

COPY --from=frontend-builder /app/frontend/dist ./staticfiles

RUN python manage.py collectstatic --noinput || true

EXPOSE 8000

CMD ["gunicorn", "--bind", ":8000", "--workers", "2", "--timeout", "120", "routeplanner.wsgi:application"]
