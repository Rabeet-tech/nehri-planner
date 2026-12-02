import hashlib
import json
import os
from datetime import datetime
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from google.adk.cli.fast_api import get_fast_api_app
from pydantic import BaseModel, Field

from nehri_agent.action_alert import AUDIO_DIR, build_action_alert, is_mock_ai, synthesize_voice
from nehri_agent.agent import run_coordinator
from nehri_agent.schedule_weather import PKT

# Default to Vertex AI so Gemini calls use Google Cloud credits, never an API key.
os.environ.setdefault("GOOGLE_GENAI_USE_VERTEXAI", "TRUE")
os.environ.setdefault("GOOGLE_CLOUD_PROJECT", "nehri-planner")
os.environ.setdefault("GOOGLE_CLOUD_LOCATION", "us-central1")
# Default USE_MOCK_AI=TRUE locally so Vertex AI & Cloud TTS are never called until credit is redeemed.
os.environ.setdefault("USE_MOCK_AI", "TRUE")

AGENT_DIR = os.path.dirname(os.path.abspath(__file__))

app: FastAPI = get_fast_api_app(
    agents_dir=AGENT_DIR,
    allow_origins=["*"],
    web=False,
)

# Daily plan cache so identical farmer inputs are never generated twice.
_PLAN_CACHE: dict[str, dict] = {}


class PlanRequest(BaseModel):
    farm_id: str = Field(default="demo-sahiwal")
    latitude: float = Field(default=30.6682)
    longitude: float = Field(default=73.1114)
    crop: str = Field(default="wheat")
    growth_stage: str = Field(default="vegetative")
    soil_water_mm: float = Field(default=40.0)
    soil_type: str = Field(default="loam")
    pump_type: str = Field(default="diesel")
    language: str = Field(default="ur")
    turn_day: str | None = Field(default=None)
    turn_start_time: str | None = Field(default=None)
    turn_duration_hours: float | None = Field(default=None)


def _plan_cache_key(payload: PlanRequest) -> str:
    today_pkt = datetime.now(PKT).date().isoformat()
    normalized = {
        "date": today_pkt,
        "farm_id": payload.farm_id.strip(),
        "lat": round(payload.latitude, 2),
        "lng": round(payload.longitude, 2),
        "crop": payload.crop.strip().lower(),
        "growth_stage": payload.growth_stage.strip().lower(),
        "soil_water_mm": round(payload.soil_water_mm, 1),
        "soil_type": payload.soil_type.strip().lower(),
        "pump_type": payload.pump_type.strip().lower(),
    }
    raw = json.dumps(normalized, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]


async def _handle_plan(payload: PlanRequest, request: Request) -> dict:
    # If turn updates are included, recompute fresh; otherwise check daily cache first.
    has_turn_update = bool(
        payload.turn_day and payload.turn_start_time and payload.turn_duration_hours
    )
    cache_key = _plan_cache_key(payload)
    lang_key = "en" if payload.language.strip().lower().startswith("en") else "ur"
    base_url = str(request.base_url).rstrip("/")

    if not has_turn_update and cache_key in _PLAN_CACHE:
        cached_plan = _PLAN_CACHE[cache_key]
        chosen_msg = cached_plan["messages"][lang_key]
        tts = synthesize_voice(text=chosen_msg, language=lang_key)
        return {
            **cached_plan,
            "language": lang_key,
            "message": chosen_msg,
            "audio_url": f"{base_url}/audio/{tts['filename']}",
            "audio_source": tts["audio_source"],
            "mock_ai": is_mock_ai(),
            "cached": True,
        }

    coord = await run_coordinator(
        farm_id=payload.farm_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        crop=payload.crop,
        growth_stage=payload.growth_stage,
        soil_water_mm=payload.soil_water_mm,
        soil_type=payload.soil_type,
        turn_day=payload.turn_day,
        turn_start_time=payload.turn_start_time,
        turn_duration_hours=payload.turn_duration_hours,
    )

    alert = await build_action_alert(
        verdict=coord["verdict"],
        reason=coord["reason"],
        crop=payload.crop,
        pump_type=payload.pump_type,
        recommended_hours=coord["recommended_hours"],
        language=lang_key,
    )

    core_plan = {
        "farm_id": payload.farm_id,
        "verdict": coord["verdict"],
        "reason": coord["reason"],
        "recommended_hours": coord["recommended_hours"],
        "messages": alert["messages"],
        "saving": alert["saving"],
        "next_turn": coord["next_turn"],
        "trace": [*coord["trace"], alert["trace_entry"]],
    }
    _PLAN_CACHE[cache_key] = core_plan

    return {
        **core_plan,
        "language": lang_key,
        "message": alert["message"],
        "audio_url": f"{base_url}/audio/{alert['audio']['filename']}",
        "audio_source": alert["audio"]["audio_source"],
        "mock_ai": is_mock_ai(),
        "cached": False,
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/plan")
async def create_plan(payload: PlanRequest, request: Request) -> dict:
    return await _handle_plan(payload=payload, request=request)


@app.post("/plan/{farm_id}")
async def create_plan_for_farm(
    farm_id: str,
    request: Request,
    payload: PlanRequest | None = None,
) -> dict:
    req = payload or PlanRequest(farm_id=farm_id)
    req.farm_id = farm_id
    return await _handle_plan(payload=req, request=request)


@app.get("/audio/{filename}")
def get_audio(filename: str) -> FileResponse:
    if Path(filename).name != filename:
        raise HTTPException(status_code=400, detail="Invalid audio filename")
    file_path = AUDIO_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    media_type = "audio/mpeg" if filename.endswith(".mp3") else "audio/wav"
    return FileResponse(path=file_path, media_type=media_type)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))
