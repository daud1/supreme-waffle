from datetime import datetime, timedelta


class ELDGenerator:
    """Service for generating ELD compliance logs based on FMCSA regulations."""

    MAX_DRIVING_HOURS_PER_DAY = 11
    MAX_ON_DUTY_HOURS_PER_DAY = 14
    MAX_CYCLE_HOURS = 70
    CYCLE_DAYS = 8
    REQUIRED_BREAK_HOURS = 0.5
    BREAK_AFTER_DRIVING_HOURS = 8

    DRIVING_SPEED_MPH = 55
    START_HOUR = 6

    def __init__(self):
        self.statuses = {
            "off_duty": "Off Duty",
            "on_duty": "On Duty (Not Driving)",
            "driving": "Driving",
            "sleeper_berth": "Sleeper Berth",
        }

    def _format_time(self, hours):
        """Convert decimal hours to HH:MM format."""
        total_minutes = int(hours * 60)
        h = total_minutes // 60
        m = total_minutes % 60
        return f"{h:02d}:{m:02d}"

    def _add_hours(self, start_time_str, hours_to_add):
        """Add hours to a time string (HH:MM)."""
        h, m = map(int, start_time_str.split(":"))
        total_minutes = h * 60 + m + int(hours_to_add * 60)
        new_h = (total_minutes // 60) % 24
        new_m = total_minutes % 60
        return f"{new_h:02d}:{new_m:02d}"

    def _calculate_distance_for_hours(self, hours):
        """Calculate miles driven for given hours."""
        return hours * self.DRIVING_SPEED_MPH

    def generate_eld_logs(self, route_info, cycle_used_hours, start_date=None):
        """Generate ELD logs for a trip."""
        if start_date is None:
            start_date = datetime.now().date()

        total_distance = route_info["total_distance_miles"]
        total_driving_hours = route_info["total_driving_hours"]
        estimated_days = route_info["estimated_days"]

        eld_logs = []
        remaining_distance = total_distance
        remaining_driving_hours = total_driving_hours

        current_day = 1
        current_time = self.START_HOUR

        current_cycle_hours = float(cycle_used_hours)

        while remaining_driving_hours > 0 or remaining_distance > 0:
            day_log = self._generate_day_log(
                day=current_day,
                start_date=start_date,
                remaining_distance=remaining_distance,
                remaining_driving_hours=remaining_driving_hours,
                current_time=current_time,
                current_cycle_hours=current_cycle_hours,
                is_first_day=(current_day == 1),
                is_last_day=(current_day >= estimated_days),
            )

            eld_logs.append(day_log)

            day_driving_hours = sum(
                entry["hours"] for entry in day_log["entries"] if entry.get("status") == "driving"
            )
            remaining_driving_hours -= day_driving_hours
            remaining_distance -= self._calculate_distance_for_hours(day_driving_hours)

            day_on_duty_hours = sum(entry["hours"] for entry in day_log["entries"])
            current_cycle_hours += day_on_duty_hours

            current_day += 1
            current_time = self.START_HOUR

            if current_day > 30:
                break

        return eld_logs

    def _generate_day_log(
        self,
        day,
        start_date,
        remaining_distance,
        remaining_driving_hours,
        current_time,
        current_cycle_hours,
        is_first_day,
        is_last_day,
    ):
        """Generate a single day's ELD log."""
        entries = []

        current_date = start_date + timedelta(days=day - 1)

        time_cursor = self.START_HOUR

        if is_first_day:
            entries.append(
                {
                    "time": self._format_time(time_cursor),
                    "status": "off_duty",
                    "location": "Starting Location",
                    "hours": 0,
                    "activity": "pre-trip",
                }
            )

        if is_first_day:
            pickup_time = 1
            entries.append(
                {
                    "time": self._format_time(time_cursor),
                    "status": "on_duty",
                    "location": "Pickup Location",
                    "hours": pickup_time,
                    "activity": "pickup",
                }
            )
            time_cursor += pickup_time
            current_time = time_cursor

        driving_today = 0
        break_time = 0

        while driving_today < self.MAX_DRIVING_HOURS_PER_DAY and remaining_driving_hours > 0:
            if driving_today > 0 and (driving_today % self.BREAK_AFTER_DRIVING_HOURS == 0):
                break_entry = {
                    "time": self._format_time(time_cursor),
                    "status": "off_duty",
                    "location": "Rest Stop",
                    "hours": self.REQUIRED_BREAK_HOURS,
                    "activity": "break",
                }
                entries.append(break_entry)
                time_cursor += self.REQUIRED_BREAK_HOURS
                break_time += self.REQUIRED_BREAK_HOURS

            hours_until_break = self.BREAK_AFTER_DRIVING_HOURS - (
                driving_today % self.BREAK_AFTER_DRIVING_HOURS
            )
            hours_until_daily_limit = self.MAX_DRIVING_HOURS_PER_DAY - driving_today
            hours_left_in_trip = remaining_driving_hours

            segment_hours = min(hours_until_break, hours_until_daily_limit, hours_left_in_trip)

            if segment_hours <= 0:
                break

            driving_entry = {
                "time": self._format_time(time_cursor),
                "status": "driving",
                "location": "Highway",
                "hours": segment_hours,
            }
            entries.append(driving_entry)

            time_cursor += segment_hours
            driving_today += segment_hours
            remaining_driving_hours -= segment_hours

        if is_last_day and remaining_driving_hours <= 0:
            dropoff_entry = {
                "time": self._format_time(time_cursor),
                "status": "on_duty",
                "location": "Dropoff Location",
                "hours": 1,
                "activity": "dropoff",
            }
            entries.append(dropoff_entry)
            time_cursor += 1

        hours_in_day = 24 - self.START_HOUR
        total_day_hours = sum(entry["hours"] for entry in entries)

        if total_day_hours < hours_in_day:
            off_duty_entry = {
                "time": self._format_time(time_cursor),
                "status": "off_duty",
                "location": "Hotel/Parking",
                "hours": hours_in_day - total_day_hours,
                "activity": "off_duty",
            }
            entries.append(off_duty_entry)

        return {
            "day": day,
            "date": current_date.isoformat(),
            "entries": entries,
            "summary": {
                "driving_hours": driving_today,
                "on_duty_hours": sum(e["hours"] for e in entries if e["status"] != "off_duty"),
                "off_duty_hours": sum(e["hours"] for e in entries if e["status"] == "off_duty"),
            },
        }

    def validate_compliance(self, eld_logs, cycle_used_hours):
        """Validate that generated logs comply with FMCSA regulations."""
        issues = []

        current_cycle_hours = float(cycle_used_hours)

        for day_log in eld_logs:
            day = day_log["day"]
            summary = day_log["summary"]

            if summary["driving_hours"] > self.MAX_DRIVING_HOURS_PER_DAY:
                issues.append(
                    {
                        "day": day,
                        "type": "driving_hours_exceeded",
                        "message": f"Day {day}: Driving hours ({summary['driving_hours']}) exceed limit of {self.MAX_DRIVING_HOURS_PER_DAY}",
                    }
                )

            if summary["on_duty_hours"] > self.MAX_ON_DUTY_HOURS_PER_DAY:
                issues.append(
                    {
                        "day": day,
                        "type": "on_duty_hours_exceeded",
                        "message": f"Day {day}: On-duty hours ({summary['on_duty_hours']}) exceed limit of {self.MAX_ON_DUTY_HOURS_PER_DAY}",
                    }
                )

            current_cycle_hours += summary["on_duty_hours"]
            if current_cycle_hours > self.MAX_CYCLE_HOURS:
                issues.append(
                    {
                        "day": day,
                        "type": "cycle_hours_exceeded",
                        "message": f"Day {day}: Cycle hours ({current_cycle_hours}) exceed limit of {self.MAX_CYCLE_HOURS}",
                    }
                )

        return issues
