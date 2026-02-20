from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .serializers import TripPlanRequestSerializer, TripPlanResponseSerializer
from .services.eld_generator import ELDGenerator
from .services.route_planner import RoutePlanner


@api_view(["POST"])
def trip_planner(request):
    serializer = TripPlanRequestSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {"error": "Invalid request data", "details": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    validated_data = serializer.validated_data

    try:
        route_planner = RoutePlanner()
        eld_generator = ELDGenerator()

        route_result = route_planner.plan_trip(
            current_location=validated_data["current_location"],
            pickup_location=validated_data["pickup_location"],
            dropoff_location=validated_data["dropoff_location"],
            cycle_used_hours=validated_data["cycle_used_hours"],
        )

        eld_logs = eld_generator.generate_eld_logs(
            route_info=route_result["route"], cycle_used_hours=validated_data["cycle_used_hours"]
        )

        route = route_result["route"]

        trip_summary = {
            "total_distance": route["total_distance_miles"],
            "total_driving_hours": route["total_driving_hours"],
            "estimated_days": route["estimated_days"],
        }

        rest_breaks = []
        for day_log in eld_logs:
            for entry in day_log.get("entries", []):
                if entry.get("activity") == "break":
                    rest_breaks.append(
                        {
                            "duration_hours": entry["hours"],
                            "break_type": "30-min break",
                            "location": entry["location"],
                            "start_time": entry["time"],
                        }
                    )

        response_data = {
            "trip_summary": trip_summary,
            "fuel_stops": route_result["fuel_stops"],
            "rest_breaks": rest_breaks,
            "eld_logs": eld_logs,
            "map_data": route_result["map_data"],
        }

        response_serializer = TripPlanResponseSerializer(data=response_data)
        if not response_serializer.is_valid():
            return Response(
                {"error": "Failed to serialize response", "details": response_serializer.errors},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(response_serializer.data, status=status.HTTP_200_OK)

    except ValueError as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        import traceback

        return Response(
            {"error": f"An error occurred: {str(e)}", "details": traceback.format_exc()},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["GET"])
def health_check(request):
    return Response({"status": "ok"}, status=status.HTTP_200_OK)
