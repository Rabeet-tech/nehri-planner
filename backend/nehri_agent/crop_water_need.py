import os

from google.adk.agents import Agent

# Stages where water stress harms yield badly ("critical stage beats a saving").
CRITICAL_STAGES = {
    "crown_root",
    "flowering",
    "heading",
    "grain_fill",
    "tasseling",
    "boll_formation",
}

# Simple crop-stage water-use factors (placeholder until Eshal's FAO-56 Kc table).
_STAGE_KC = {
    "initial": 0.45,
    "crown_root": 0.75,
    "vegetative": 0.85,
    "flowering": 1.15,
    "heading": 1.15,
    "tasseling": 1.15,
    "boll_formation": 1.15,
    "grain_fill": 1.05,
    "maturity": 0.50,
}

# Safe minimum soil water (mm) by soil type before crop feels stress.
_SOIL_MIN_MM = {
    "sandy": 20.0,
    "loam": 25.0,
    "clay": 30.0,
}

# Urdu crop names for natural farmer-facing reasons.
_CROP_UR = {
    "wheat": "گندم",
    "rice": "دھان",
    "sugarcane": "گنے",
    "cotton": "کپاس",
    "maize": "مکئی",
}


def calculate_water_balance(
    crop: str,
    growth_stage: str,
    soil_water_mm: float,
    forecast_daily: list[dict],
    days_until_next_turn: int = 3,
    soil_type: str = "loam",
) -> dict:
    """Placeholder water-balance math.

    Clean interface designed so Eshal's FAO-56 water_balance() can replace this
    function directly later without changing the agent or API.

    Args:
        crop: Crop name, e.g. 'wheat', 'rice', 'sugarcane', 'cotton', 'maize'.
        growth_stage: Current stage, e.g. 'initial', 'vegetative', 'flowering',
            'grain_fill', 'maturity', or 'crown_root'.
        soil_water_mm: Estimated available soil water today in millimetres.
        forecast_daily: List of daily forecast dicts from get_forecast()
            (each containing date, rainMm, rainProb, tMax, et0Mm).
        days_until_next_turn: Whole days until the next canal turn (default 3).
        soil_type: One of 'sandy', 'loam', 'clay' (default 'loam').

    Returns:
        Structured water-need assessment for the field.
    """
    crop_key = crop.strip().lower()
    stage_key = growth_stage.strip().lower().replace(" ", "_")
    soil_key = soil_type.strip().lower()

    is_critical = stage_key in CRITICAL_STAGES
    kc = _STAGE_KC.get(stage_key, 0.85)
    if crop_key == "rice":
        kc += 0.15

    safe_min_mm = _SOIL_MIN_MM.get(soil_key, 25.0)
    if is_critical:
        # Product rule: a critical growth stage beats a saving — keep extra buffer.
        safe_min_mm += 10.0

    horizon = max(1, min(int(days_until_next_turn), len(forecast_daily) or 1))
    water = float(soil_water_mm)
    stress_date = None
    expected_rain_mm = 0.0

    for day in forecast_daily[:horizon]:
        et0 = day.get("et0Mm")
        if et0 is None:
            t_max = day.get("tMax") or 28.0
            et0 = max(1.5, (float(t_max) - 10.0) * 0.2)

        daily_loss = float(et0) * kc
        rain_mm = float(day.get("rainMm") or 0.0)
        rain_prob = float(day.get("rainProb") or 0.0)
        effective_rain = rain_mm * 0.8 if rain_prob >= 50 else 0.0
        expected_rain_mm += effective_rain

        water = max(0.0, water - daily_loss + effective_rain)
        if stress_date is None and water < safe_min_mm:
            stress_date = day.get("date")

    soil_water_at_turn = round(water, 1)
    expected_rain_mm = round(expected_rain_mm, 1)

    crop_ur = _CROP_UR.get(crop_key, "فصل")

    if soil_water_at_turn < safe_min_mm:
        deficit_mm = round(safe_min_mm - soil_water_at_turn, 1)
        # Rough tubewell hours estimate (placeholder: ~10 mm per hour, min 1.5 h).
        recommended_hours = round(max(1.5, min(4.0, (deficit_mm + 10.0) / 10.0)), 1)
        needs_water = True
        suggested_action = "water_tonight"
        if is_critical:
            reason_en = (
                f"Your {crop_key} crop is in a critical growth stage and soil moisture "
                "will run low before your canal turn, so light watering is needed."
            )
            reason_ur = (
                f"آپ کی {crop_ur} کی فصل اس وقت نازک مرحلے میں ہے اور نہری واری سے پہلے زمین میں وتر کم ہو جائے گا، "
                "اس لیے ہلکا پانی لگانا ضروری ہے۔"
            )
        else:
            reason_en = (
                "Soil moisture will run low before your canal turn, "
                f"so your {crop_key} field needs water tonight."
            )
            reason_ur = (
                "اگلی نہری واری سے پہلے کھیت میں وتر کم ہو جائے گا، "
                f"اس لیے آج رات {crop_ur} کی فصل کو پانی لگانا بہتر ہے۔"
            )
    elif expected_rain_mm >= 10.0:
        needs_water = False
        recommended_hours = 0.0
        suggested_action = "skip"
        reason_en = (
            f"About {expected_rain_mm:g} mm of rain is expected before your canal turn, "
            "keeping enough moisture in the soil."
        )
        reason_ur = (
            f"آپ کی نہری واری سے پہلے تقریباً {expected_rain_mm:g} ملی میٹر بارش متوقع ہے، "
            "جس سے کھیت میں وتر برقرار رہے گا۔"
        )
    else:
        needs_water = False
        recommended_hours = 0.0
        suggested_action = "wait_for_canal_turn"
        reason_en = (
            "Your field has enough soil moisture to last until your canal turn. "
            "No need to run the tubewell."
        )
        # No day count here: `horizon` is rounded up for the water balance, and
        # the app already shows the exact countdown to the turn.
        reason_ur = "آپ کی نہری واری آنے تک کھیت میں وتر کافی ہے۔ ٹیوب ویل چلانے کی ضرورت نہیں۔"

    return {
        "crop": crop_key,
        "growth_stage": stage_key,
        "soil_type": soil_key,
        "critical_stage": is_critical,
        "soil_water_now_mm": round(float(soil_water_mm), 1),
        "soil_water_at_turn_mm": soil_water_at_turn,
        "safe_min_mm": safe_min_mm,
        "expected_rain_mm": expected_rain_mm,
        "stress_date": stress_date,
        "needs_water_before_turn": needs_water,
        "recommended_hours": recommended_hours,
        "suggested_action": suggested_action,
        "reason": reason_en,
        "reasons": {"ur": reason_ur, "en": reason_en},
        "model_source": "placeholder_v1",
    }


def check_crop_water_need(
    crop: str,
    growth_stage: str,
    soil_water_mm: float,
    forecast_daily: list[dict],
    days_until_next_turn: int = 3,
    soil_type: str = "loam",
) -> dict:
    """Decide whether a field needs tubewell water before its next canal turn.

    Args:
        crop: Crop name (wheat, rice, sugarcane, cotton, maize).
        growth_stage: Current growth stage (initial, crown_root, vegetative,
            flowering, grain_fill, maturity).
        soil_water_mm: Today's available soil water in mm.
        forecast_daily: 7-day forecast list from Schedule & Weather's get_forecast().
        days_until_next_turn: Days until the next canal turn.
        soil_type: Soil type (sandy, loam, clay).

    Returns:
        Water-need decision, critical-stage flag, projected soil water, and plain reason.
    """
    return calculate_water_balance(
        crop=crop,
        growth_stage=growth_stage,
        soil_water_mm=soil_water_mm,
        forecast_daily=forecast_daily,
        days_until_next_turn=days_until_next_turn,
        soil_type=soil_type,
    )


crop_water_need_agent = Agent(
    name="crop_water_need_agent",
    model=os.environ.get("GEMINI_MODEL", "gemini-3.8-flash"),
    description="Checks crop water need before the next canal turn using soil water, growth stage, and weather forecast.",
    instruction=(
        "You are the Crop Water-Need specialist for Nehri Planner. "
        "Always call check_crop_water_need with the crop, growth_stage, soil_water_mm, "
        "forecast_daily, and days_until_next_turn. "
        "Remember: a critical growth stage beats a saving. If unsure or the farmer says soil looks dry, "
        "prefer a light irrigation and explain why clearly. Never advise skipping a canal turn."
    ),
    tools=[check_crop_water_need],
)
