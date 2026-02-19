# Spotter Assessment Plan: Truck Route & ELD Log Planner (Updated)

## Project Overview

Build a full-stack Django + React application that:

1. Takes truck trip details as inputs
2. Outputs route instructions with driving directions
3. Generates ELD (Electronic Logging Device) daily log sheets

> **Note**: Fuel stops feature removed to simplify development. Can be added later.

---

## Requirements Analysis

### Inputs

- Current location (address)
- Pickup location (address)
- Dropoff location (address)
- Current Cycle Used (hours)

### Outputs

- Interactive map showing route (using free map API)
- Daily Log Sheets filled out (ELD logs) - multiple for longer trips

### Assumptions

- Property-carrying driver: 70hrs/8days cycle
- No adverse driving conditions
- 1 hour for pickup and drop-off
- Average truck speed: 55 mph
- 11-hour driving limit per day
- 14-hour on-duty limit per day
- 30-minute break required after 8 hours of driving

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Frontend                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │ Input Form  │  │ Map Display │  │ ELD Log Visualization   │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Django Backend                            │
│  ┌─────────────┐  ┌─────────────────────────────────────────┐  │
│  │ Trip API    │  │         Route Planning Service          │  │
│  │             │  │  - Distance calculation                 │  │
│  │             │  │  - Driving time estimation              │  │
│  └─────────────┘  └─────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              ELD Log Generation Service                    ││
│  │  - 70-hour/8-day cycle rules                               ││
│  │  - 11-hour driving limit, 14-hour on-duty limit           ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan (Commit-Sized Chunks)

### Chunk 1: Backend Setup

**Objective**: Set up Django project with trips app

- [ ] Install dependencies (already in pyproject.toml)
- [ ] Create Django app: `trips`
- [ ] Create basic Django settings configuration
- [ ] Verify Django runs successfully

**Files to create/modify**:
- `trips/__init__.py`
- `trips/apps.py`
- `trips/admin.py`
- `trips/models.py` (empty for now, or simple Trip model)

---

### Chunk 2: Route Planning Service

**Objective**: Create service to calculate route distances

- [ ] Create `RoutePlanner` class in `trips/services/route_planner.py`
- [ ] Implement distance calculation using OpenRouteService API
- [ ] Calculate total driving hours based on 55 mph average
- [ ] Estimate number of days for trip
- [ ] Return GeoJSON for map visualization

**Files to create**:
- `trips/services/route_planner.py`

---

### Chunk 3: ELD Log Generation Service

**Objective**: Create service to generate ELD compliance logs

- [ ] Create `ELDGenerator` class in `trips/services/eld_generator.py`
- [ ] Implement 70-hour/8-day cycle tracking
- [ ] Implement 11-hour driving limit per day
- [ ] Implement 14-hour on-duty limit per day
- [ ] Implement 30-minute break after 8 hours driving
- [ ] Generate daily log entries with timestamps
- [ ] Account for 1-hour pickup and 1-hour dropoff

**Files to create**:
- `trips/services/eld_generator.py`

---

### Chunk 4: REST API Endpoints

**Objective**: Create API endpoints for trip planning

- [ ] Create Django REST Framework views
- [ ] POST `/api/trip-planner/` endpoint
  - Input: current_location, pickup_location, dropoff_location, cycle_used_hours
  - Output: route overview, eld_logs[], map_data
- [ ] Create serializers for request/response
- [ ] Configure URL routing

**Files to create/modify**:
- `trips/views.py`
- `trips/serializers.py`
- `trips/urls.py`
- `routeplanner/urls.py`

---

### Chunk 5: Frontend Setup

**Objective**: Set up React with Vite

- [ ] Initialize React project with Vite (already exists)
- [ ] Install dependencies: react-leaflet, leaflet, axios, date-fns
- [ ] Create basic App component structure

**Files to check/modify**:
- `frontend/package.json`
- `frontend/src/App.jsx`

---

### Chunk 6: Trip Input Form

**Objective**: Create form for trip details input

- [ ] Create `TripInputForm` component
- [ ] Add fields: current location, pickup location, dropoff location, cycle used
- [ ] Use Nominatim for address geocoding
- [ ] Add form validation
- [ ] Submit to backend API

**Files to create**:
- `frontend/src/components/TripInputForm.jsx`

---

### Chunk 7: Map Visualization

**Objective**: Display route on interactive map

- [ ] Create `RouteMap` component using React-Leaflet
- [ ] Display start/end markers
- [ ] Draw polyline for route path
- [ ] Center map on route bounds

**Files to create**:
- `frontend/src/components/RouteMap.jsx`

---

### Chunk 8: ELD Log Viewer

**Objective**: Display ELD logs in readable format

- [ ] Create `ELDLogViewer` component
- [ ] Show day tabs for multi-day trips
- [ ] Display 24-hour timeline per day
- [ ] Color-code by status: driving (red), on-duty (yellow), off-duty (green)
- [ ] Show pickup/dropoff markers

**Files to create**:
- `frontend/src/components/ELDLogViewer.jsx`

---

### Chunk 9: Integration & Polish

**Objective**: Connect all components and polish UI

- [ ] Connect form submission to API
- [ ] Display results (map + ELD logs)
- [ ] Add loading states
- [ ] Add error handling
- [ ] Basic styling improvements

**Files to modify**:
- `frontend/src/App.jsx`
- `frontend/src/App.css` (or create new CSS)

---

## API Specification

### POST /api/trip-planner/

**Request:**

```json
{
  "current_location": "New York, NY",
  "pickup_location": "Chicago, IL",
  "dropoff_location": "Los Angeles, CA",
  "cycle_used_hours": 35
}
```

**Response:**

```json
{
  "route": {
    "total_distance_miles": 2800,
    "total_driving_hours": 51,
    "estimated_days": 3,
    "start_location": {"lat": 40.7128, "lon": -74.0060, "name": "New York, NY"},
    "end_location": {"lat": 34.0522, "lon": -118.2437, "name": "Los Angeles, CA"}
  },
  "eld_logs": [
    {
      "day": 1,
      "date": "2024-01-01",
      "entries": [
        {"time": "06:00", "status": "off_duty", "location": "New York, NY", "hours": 0},
        {"time": "07:00", "status": "on_duty", "location": "New York, NY", "hours": 1, "activity": "pickup"},
        {"time": "08:00", "status": "driving", "location": "I-80", "hours": 1},
        {"time": "12:00", "status": "driving", "location": "I-80", "hours": 4},
        {"time": "12:30", "status": "off_duty", "location": "Rest Stop", "hours": 0.5, "activity": "break"},
        {"time": "13:00", "status": "driving", "location": "I-80", "hours": 0.5},
        {"time": "18:00", "status": "driving", "location": "I-80", "hours": 5},
        {"time": "19:00", "status": "off_duty", "location": "Hotel", "hours": 1, "activity": "off_duty"}
      ]
    }
  ],
  "map_data": {
    "type": "FeatureCollection",
    "features": [...]
  }
}
```

---

## File Structure

```
spotter_assessment/
├── routeplanner/              
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── trips/                    
│   ├── __init__.py
│   ├── apps.py
│   ├── admin.py
│   ├── models.py
│   ├── views.py
│   ├── serializers.py
│   ├── urls.py
│   └── services/
│       ├── __init__.py
│       ├── route_planner.py
│       └── eld_generator.py
├── frontend/                 
│   ├── src/
│   │   ├── components/
│   │   │   ├── TripInputForm.jsx
│   │   │   ├── RouteMap.jsx
│   │   │   └── ELDLogViewer.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
└── plans/
    └── plan.md
```

---

## Dependencies

### Backend (Python)

- django>=6.0.2
- djangorestframework
- openrouteservice
- geojson

### Frontend (JavaScript)

- react
- react-dom
- react-leaflet
- leaflet
- axios
- date-fns

---

## Key Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Map API | Leaflet + OpenStreetMap | Free, no API key required |
| Routing API | OpenRouteService | Free tier available, good US coverage |
| Geocoding | Nominatim | Free, no API key required |
| Database | SQLite (default) | Simple for now, no persistence needed |
| Frontend | React + Vite | Fast development, modern tooling |

---

## Data Flow

```mermaid
graph TD
    A[User Input Form] -->|POST trip details| B[Django API]
    B --> C[Route Planner Service]
    C -->|Route request| D[OpenRouteService API]
    D -->|Route geometry| C
    C --> E[ELD Generator Service]
    E -->|ELD logs| B
    B -->|Response| A
    A -->|Display| F[Map + ELD Log Viewer]
```
