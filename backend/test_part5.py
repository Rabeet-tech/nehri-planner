"""Quick local test for Part 5 (Crop Water-Need tool — free, no Gemini credits used)."""

from nehri_agent.crop_water_need import check_crop_water_need
from nehri_agent.schedule_weather import get_forecast

# Fetch live 7-day forecast for Sahiwal, Punjab
live_forecast = get_forecast(latitude=30.6682, longitude=73.1114)["daily"]

print("=== Case 1: Wheat in critical stage (flowering), low soil water ===")
case1 = check_crop_water_need(
    crop="wheat",
    growth_stage="flowering",
    soil_water_mm=28.0,
    forecast_daily=live_forecast,
    days_until_next_turn=3,
    soil_type="loam",
)
print(case1)

print("\n=== Case 2: Sugarcane with heavy rain forecast ===")
rainy_forecast = [
    {"date": "2026-12-03", "rainMm": 0.0, "rainProb": 10, "tMax": 22.0, "et0Mm": 2.0},
    {"date": "2026-12-04", "rainMm": 22.0, "rainProb": 80, "tMax": 20.0, "et0Mm": 1.5},
    {"date": "2026-12-05", "rainMm": 5.0, "rainProb": 60, "tMax": 21.0, "et0Mm": 1.8},
]
case2 = check_crop_water_need(
    crop="sugarcane",
    growth_stage="vegetative",
    soil_water_mm=38.0,
    forecast_daily=rainy_forecast,
    days_until_next_turn=3,
    soil_type="clay",
)
print(case2)

print("\n=== Case 3: Wheat with enough soil water to wait for canal turn ===")
case3 = check_crop_water_need(
    crop="wheat",
    growth_stage="vegetative",
    soil_water_mm=45.0,
    forecast_daily=live_forecast,
    days_until_next_turn=3,
    soil_type="loam",
)
print(case3)
