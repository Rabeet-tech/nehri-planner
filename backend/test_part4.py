"""Quick local test for Part 4 (Schedule & Weather tools — free, no Gemini credits used)."""

from nehri_agent.schedule_weather import get_forecast, get_turns, save_turn

print("=== 1. Saving a weekly canal turn ===")
saved = save_turn(
    day="Tuesday",
    start_time="02:30",
    duration_hours=1.5,
    farm_id="sahiwal-test",
)
print(saved)

print("\n=== 2. Reading saved turns back ===")
turns = get_turns(farm_id="sahiwal-test")
print(turns)

print("\n=== 3. Fetching 7-day forecast for Sahiwal, Punjab (Open-Meteo) ===")
forecast = get_forecast(latitude=30.6682, longitude=73.1114)
for day in forecast["daily"]:
    print(
        f"  {day['date']}: rain={day['rainMm']} mm "
        f"(chance {day['rainProb']}%), max temp={day['tMax']} C, ET0={day['et0Mm']} mm"
    )

print("\n=== 4. Checking 3-hour cache ===")
cached = get_forecast(latitude=30.6682, longitude=73.1114)
print(f"Second call used cache: {cached['cached']}")
