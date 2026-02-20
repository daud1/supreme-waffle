from rest_framework import serializers


class TripPlanRequestSerializer(serializers.Serializer):
    current_location = serializers.CharField(max_length=255)
    pickup_location = serializers.CharField(max_length=255)
    dropoff_location = serializers.CharField(max_length=255)
    cycle_used_hours = serializers.DecimalField(
        max_digits=4, decimal_places=1, min_value=0, max_value=70, required=False, default=0
    )


class LocationSerializer(serializers.Serializer):
    lat = serializers.FloatField()
    lon = serializers.FloatField()
    name = serializers.CharField()


class RouteSerializer(serializers.Serializer):
    total_distance_miles = serializers.FloatField()
    total_driving_hours = serializers.FloatField()
    estimated_days = serializers.IntegerField()
    start_location = LocationSerializer()
    pickup_location = LocationSerializer()
    end_location = LocationSerializer()


class FuelStopSerializer(serializers.Serializer):
    day = serializers.IntegerField()
    miles_from_start = serializers.FloatField()
    estimated_time = serializers.CharField()
    location = serializers.CharField()


class ELDEntrySerializer(serializers.Serializer):
    time = serializers.CharField()
    status = serializers.CharField()
    location = serializers.CharField()
    hours = serializers.FloatField()
    activity = serializers.CharField(required=False, allow_null=True)


class ELDDayLogSerializer(serializers.Serializer):
    day = serializers.IntegerField()
    date = serializers.CharField()
    entries = ELDEntrySerializer(many=True)


class ELDLogSummarySerializer(serializers.Serializer):
    driving_hours = serializers.FloatField()
    on_duty_hours = serializers.FloatField()
    off_duty_hours = serializers.FloatField()


class ELDDayLogWithSummarySerializer(serializers.Serializer):
    day = serializers.IntegerField()
    date = serializers.CharField()
    entries = ELDEntrySerializer(many=True)
    summary = ELDLogSummarySerializer()


class TripPlanResponseSerializer(serializers.Serializer):
    trip_summary = serializers.JSONField()
    fuel_stops = FuelStopSerializer(many=True)
    rest_breaks = serializers.JSONField()
    eld_logs = ELDDayLogWithSummarySerializer(many=True)
    map_data = serializers.JSONField()
