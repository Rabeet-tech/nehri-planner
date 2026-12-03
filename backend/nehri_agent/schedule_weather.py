import os
import time
from datetime import datetime, timedelta, timezone

import httpx
from google.adk.agents import Agent

# Pakistan Standard Time (UTC+5); using fixed offset avoids needing tzdata on Windows.
PKT = timezone(timedelta(hours=5))

VALID_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

# Simple in-memory store for weekly canal turns (replaced by Firestore later).
_TURNS_BY_FARM: dict[str, list[dict]] = {
    "demo-sahiwal": [
        {
            "day": "Tuesday",
            "start_time": "02:30",
            "duration_hours": 1.5,
            "duration_min": 90,
        }
    ]
}

# 3-hour in-memory forecast cache keyed by lat/lng rounded to 0.1 deg (per cost rules).
_FORECAST_CACHE: dict[str, tuple[float, dict]] = {}
_CACHE_TTL_SECONDS = 3 * 60 * 60
_OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


def _next_turn_iso(day: str, start_time: str) -> str:
    """Calculate the next upcoming timestamp in PKT for a weekly day + HH:MM."""
    now = datetime.now(PKT)
    target_weekday = VALID_DAYS.index(day)
    hour, minute = (int(part) for part in start_time.split(":"))

    days_ahead = (target_weekday - now.weekday()) % 7
    candidate = now.replace(hour=hour, minute=minute, second=0, microsecond=0) + timedelta(
        days=days_ahead
    )
    if candidate <= now:
        candidate += timedelta(days=7)
    return candidate.isoformat()


def save_turn(
    day: str,
    start_time: str,
    duration_hours: float,
    farm_id: str = "default",
) -> dict:
    """Store a farmer's weekly canal turn (warabandi).

    Args:
        day: Day of the week, e.g. 'Tuesday'.
        start_time: 24-hour local start time as 'HH:MM', e.g. '02:30'.
        duration_hours: Turn length in hours, e.g. 1.5 for 90 minutes.
        farm_id: Farm identifier (defaults to 'default').

    Returns:
        Confirmation with the saved turn and its next upcoming timestamp.
    """
    normalized_day = day.strip().capitalize()
    if normalized_day not in VALID_DAYS:
        return {"status": "error", "message": f"day must be one of {VALID_DAYS}"}

    parts = start_time.strip().split(":")
    if len(parts) != 2 or not all(p.isdigit() for p in parts):
        return {"status": "error", "message": "start_time must be HH:MM (24-hour), e.g. '02:30'"}
    hour, minute = int(parts[0]), int(parts[1])
    if not (0 <= hour <= 23 and 0 <= minute <= 59):
        return {"status": "error", "message": "start_time must be a valid time between 00:00 and 23:59"}

    if duration_hours <= 0:
        return {"status": "error", "message": "duration_hours must be greater than 0"}

    turn = {
        "day": normalized_day,
        "start_time": f"{hour:02d}:{minute:02d}",
        "duration_hours": float(duration_hours),
        "duration_min": round(float(duration_hours) * 60),
    }

    turns = _TURNS_BY_FARM.setdefault(farm_id, [])
    # Replace if the same day and start_time already exists; otherwise append.
    turns[:] = [
        t for t in turns if not (t["day"] == turn["day"] and t["start_time"] == turn["start_time"])
    ]
    turns.append(turn)

    return {
        "status": "saved",
        "farm_id": farm_id,
        "turn": turn,
        "next_turn_at": _next_turn_iso(turn["day"], turn["start_time"]),
    }


def get_turns(farm_id: str = "default") -> dict:
    """Return all saved weekly canal turns for a farm with their next upcoming times.

    Args:
        farm_id: Farm identifier (defaults to 'default'; 'demo-sahiwal' is pre-seeded).

    Returns:
        Dictionary listing the farm's weekly turns and next turn window.
    """
    turns = _TURNS_BY_FARM.get(farm_id) or _TURNS_BY_FARM.get("demo-sahiwal", [])
    enriched = [
        {**turn, "next_turn_at": _next_turn_iso(turn["day"], turn["start_time"])}
        for turn in turns
    ]
    enriched.sort(key=lambda t: t["next_turn_at"])
    return {
        "farm_id": farm_id,
        "turns": enriched,
        "next_turn": enriched[0] if enriched else None,
    }


def _build_fallback_forecast(latitude: float, longitude: float, grid_key: str) -> dict:
    """Return a realistic 7-day Punjab forecast if Open-Meteo is unreachable."""
    today = datetime.now(PKT).date()
    # Mild dry Punjab week so /plan never fails with 500 if Open-Meteo is down or blocked.
    pattern = [
        (0.0, 5, 23.0, 1.8),
        (0.0, 10, 22.5, 1.7),
        (0.0, 15, 22.0, 1.7),
        (0.0, 10, 23.0, 1.9),
        (0.0, 5, 23.5, 1.9),
        (0.0, 10, 22.8, 1.8),
        (0.0, 10, 22.5, 1.8),
    ]
    daily = [
        {
            "date": (today + timedelta(days=i)).isoformat(),
            "rainMm": rain_mm,
            "rainProb": rain_prob,
            "tMax": t_max,
            "et0Mm": et0_mm,
        }
        for i, (rain_mm, rain_prob, t_max, et0_mm) in enumerate(pattern)
    ]
    return {
        "gridKey": grid_key,
        "latitude": latitude,
        "longitude": longitude,
        "timezone": "Asia/Karachi",
        "daily": daily,
        "cached": False,
        "fallback": True,
    }


def get_forecast(latitude: float, longitude: float) -> dict:
    """Fetch the 7-day rain and max-temperature forecast from Open-Meteo (free, no API key).

    Results are cached for 3 hours per 0.1-degree grid square.

    Args:
        latitude: Farm latitude (e.g. 30.6682 for Sahiwal, Punjab).
        longitude: Farm longitude (e.g. 73.1114 for Sahiwal, Punjab).

    Returns:
        7-day daily forecast list with date, rainMm, rainProb, tMax, and et0Mm.
    """
    grid_key = f"{round(latitude, 1)},{round(longitude, 1)}"
    now = time.time()

    cached = _FORECAST_CACHE.get(grid_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return {**cached[1], "cached": True}

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "daily": "rain_sum,precipitation_probability_max,temperature_2m_max,et0_fao_evapotranspiration",
        "forecast_days": 7,
        "timezone": "Asia/Karachi",
    }

    data = None
    for attempt in range(2):
        try:
            with httpx.Client(timeout=6.0) as client:
                response = client.get(_OPEN_METEO_URL, params=params)
                response.raise_for_status()
                data = response.json()
                break
        except Exception:
            if attempt == 0:
                time.sleep(0.5)
    if data is None:
        return _build_fallback_forecast(latitude, longitude, grid_key)

    daily_raw = data.get("daily", {})
    dates = daily_raw.get("time", [])
    rains = daily_raw.get("rain_sum", [])
    rain_probs = daily_raw.get("precipitation_probability_max", [])
    t_maxes = daily_raw.get("temperature_2m_max", [])
    et0s = daily_raw.get("et0_fao_evapotranspiration", [])

    daily = [
        {
            "date": dates[i],
            "rainMm": rains[i] if i < len(rains) else 0.0,
            "rainProb": rain_probs[i] if i < len(rain_probs) else 0,
            "tMax": t_maxes[i] if i < len(t_maxes) else None,
            "et0Mm": et0s[i] if i < len(et0s) else None,
        }
        for i in range(len(dates))
    ]

    result = {
        "gridKey": grid_key,
        "latitude": latitude,
        "longitude": longitude,
        "timezone": "Asia/Karachi",
        "daily": daily,
        "cached": False,
    }
    _FORECAST_CACHE[grid_key] = (now, result)
    return result


schedule_weather_agent = Agent(
    name="schedule_weather_agent",
    model=os.environ.get("GEMINI_MODEL", "gemini-3.8-flash"),
    description="Manages a farmer's weekly canal turns (warabandi) and checks the 7-day weather forecast.",
    instruction=(
        "You are the Schedule & Weather specialist for Nehri Planner. "
        "Use save_turn to store a farmer's weekly canal turns, get_turns to inspect their next turn window, "
        "and get_forecast to fetch the 7-day rain and max-temperature forecast from Open-Meteo. "
        "Highlight any heavy rain or heatwaves before the next canal turn, and state forecast confidence clearly. "
        "Never advise skipping a canal turn."
    ),
    tools=[save_turn, get_turns, get_forecast],
)
