import math

import geojson
from django.conf import settings


class RoutePlanner:
    """Service for calculating truck route distances and generating map data."""

    AVERAGE_SPEED_MPH = 55
    FUEL_STOP_INTERVAL_MILES = 1000
    PICKUP_HOURS = 1
    DROPOFF_HOURS = 1

    def __init__(self, api_key=None):
        self.api_key = api_key or getattr(settings, "ORS_API_KEY", "")

    def geocode_address(self, address):
        """Geocode an address using Nominatim (OpenStreetMap)."""
        import requests

        for addr in [address, address.split(",")[0].strip()]:
            url = "https://nominatim.openstreetmap.org/search"
            params = {"q": addr, "format": "json", "limit": 1}
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            }

            try:
                response = requests.get(url, params=params, headers=headers, timeout=15)
                response.raise_for_status()
                data = response.json()

                if data and len(data) > 0:
                    return {
                        "lat": float(data[0]["lat"]),
                        "lon": float(data[0]["lon"]),
                        "name": data[0].get("display_name", address),
                    }
            except Exception as e:
                print(f"Geocoding error for {addr}: {e}")
                continue

        return None

    def calculate_distance(self, start_coords, end_coords):
        """Calculate distance between two coordinates using Haversine formula."""
        lat1, lon1 = math.radians(start_coords["lat"]), math.radians(start_coords["lon"])
        lat2, lon2 = math.radians(end_coords["lat"]), math.radians(end_coords["lon"])

        dlat = lat2 - lat1
        dlon = lon2 - lon1

        a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
        c = 2 * math.asin(math.sqrt(a))

        radius_miles = 3956

        return radius_miles * c

    def get_route_geometry(self, start_coords, end_coords):
        """Get route geometry from OSRM."""
        import requests

        url = f"http://router.project-osrm.org/route/v1/driving/{start_coords['lon']},{start_coords['lat']};{end_coords['lon']},{end_coords['lat']}"
        params = {"overview": "full", "geometries": "geojson"}

        try:
            response = requests.get(url, params=params, timeout=15)
            response.raise_for_status()
            data = response.json()

            if data.get("code") == "Ok" and data.get("routes"):
                geometry = data["routes"][0]["geometry"]["coordinates"]
                return [[coord[1], coord[0]] for coord in geometry]

            return self._create_straight_line(start_coords, end_coords)
        except Exception as e:
            print(f"Route API error: {e}")
            return self._create_straight_line(start_coords, end_coords)

    def _create_straight_line(self, start_coords, end_coords):
        """Create a straight line between two points for fallback."""
        return [[start_coords["lat"], start_coords["lon"]], [end_coords["lat"], end_coords["lon"]]]

    def calculate_total_distance(self, current_location, pickup_location, dropoff_location):
        """Calculate total distance for the full trip."""
        leg1 = self.calculate_distance(current_location, pickup_location)
        leg2 = self.calculate_distance(pickup_location, dropoff_location)

        return leg1 + leg2

    def calculate_driving_hours(self, total_distance):
        """Calculate total driving hours based on average speed."""
        return total_distance / self.AVERAGE_SPEED_MPH

    def estimate_trip_days(self, total_distance, cycle_used_hours):
        """Estimate number of days for the trip."""
        daily_driving_limit = 11
        daily_on_duty_limit = 14

        total_driving_hours = self.calculate_driving_hours(total_distance)

        total_on_duty_hours = total_driving_hours + self.PICKUP_HOURS + self.DROPOFF_HOURS

        days_for_driving = math.ceil(total_driving_hours / daily_driving_limit)

        days_for_on_duty = math.ceil(total_on_duty_hours / daily_on_duty_limit)

        max_cycle_hours = 70 - float(cycle_used_hours)
        days_for_cycle = (
            math.ceil(total_on_duty_hours / max_cycle_hours)
            if max_cycle_hours > 0
            else days_for_driving
        )

        return max(days_for_driving, days_for_on_duty, days_for_cycle)

    def calculate_fuel_stops(self, total_distance):
        """Calculate estimated fuel stop positions."""
        fuel_stops = []

        if total_distance <= self.FUEL_STOP_INTERVAL_MILES:
            return fuel_stops

        num_stops = math.floor(total_distance / self.FUEL_STOP_INTERVAL_MILES)

        for i in range(1, num_stops + 1):
            miles_from_start = i * self.FUEL_STOP_INTERVAL_MILES
            hours_from_start = miles_from_start / self.AVERAGE_SPEED_MPH

            day = math.ceil(hours_from_start / 11)

            estimated_hour = 6 + (hours_from_start % 11)
            estimated_time = f"{int(estimated_hour % 24):02d}:{int((estimated_hour % 1) * 60):02d}"

            fuel_stops.append(
                {
                    "day": day,
                    "miles_from_start": miles_from_start,
                    "estimated_time": estimated_time,
                    "location": "Along route",
                }
            )

        return fuel_stops

    def create_map_data(self, current_location, pickup_location, dropoff_location):
        """Create GeoJSON map data for the route."""
        route_coords = self.get_route_geometry(current_location, dropoff_location)

        features = [
            geojson.Feature(
                properties={"type": "start", "name": current_location.get("name", "Start")},
                geometry=geojson.Point((current_location["lon"], current_location["lat"])),
            ),
            geojson.Feature(
                properties={"type": "pickup", "name": pickup_location.get("name", "Pickup")},
                geometry=geojson.Point((pickup_location["lon"], pickup_location["lat"])),
            )
            if current_location != pickup_location
            else None,
            geojson.Feature(
                properties={"type": "end", "name": dropoff_location.get("name", "Destination")},
                geometry=geojson.Point((dropoff_location["lon"], dropoff_location["lat"])),
            ),
            geojson.Feature(
                properties={"type": "route"}, geometry=geojson.LineString(route_coords)
            ),
        ]

        features = [f for f in features if f is not None]

        return geojson.FeatureCollection(features)

    def plan_trip(self, current_location, pickup_location, dropoff_location, cycle_used_hours):
        """Main method to plan a complete trip."""
        current = self.geocode_address(current_location)
        pickup = self.geocode_address(pickup_location)
        dropoff = self.geocode_address(dropoff_location)

        if not all([current, pickup, dropoff]):
            raise ValueError(
                f"Could not geocode one or more locations: {current_location}, {pickup_location}, {dropoff_location}"
            )

        total_distance = self.calculate_total_distance(current, pickup, dropoff)

        total_driving_hours = self.calculate_driving_hours(total_distance)

        estimated_days = self.estimate_trip_days(total_distance, cycle_used_hours)

        fuel_stops = self.calculate_fuel_stops(total_distance)

        map_data = self.create_map_data(current, pickup, dropoff)

        return {
            "route": {
                "total_distance_miles": round(total_distance, 1),
                "total_driving_hours": round(total_driving_hours, 1),
                "estimated_days": estimated_days,
                "start_location": current,
                "pickup_location": pickup,
                "end_location": dropoff,
            },
            "fuel_stops": fuel_stops,
            "map_data": map_data,
        }
