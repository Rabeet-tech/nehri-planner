import hashlib
import json
import os
from datetime import datetime
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from google.adk.cli.fast_api import get_fast_api_app
from pydantic import BaseModel, Field

from nehri_agent.action_alert import AUDIO_DIR, build_action_alert, is_mock_ai, synthesize_voice
from nehri_agent.agent import run_coordinator
from nehri_agent.schedule_weather import PKT

# Default to Vertex AI so Gemini calls use Google Cloud credits, never an API key.
os.environ.setdefault("GOOGLE_GENAI_USE_VERTEXAI", "TRUE")
os.environ.setdefault("GOOGLE_CLOUD_PROJECT", "nehri-planner")
os.environ.setdefault("GOOGLE_CLOUD_LOCATION", "global")
os.environ.setdefault("GEMINI_MODEL", "gemini-3.8-flash")
os.environ.setdefault("GEMINI_FLASH_LITE_MODEL", "gemini-3.5-flash-lite")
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

# Plain, spoken-friendly bilingual errors (no error codes, always offers one clear fix).
BILINGUAL_ERRORS: dict[str, dict[str, str]] = {
    "validation": {
        "ur": "براہِ کرم کھیت اور نہری واری کی درست معلومات درج کر کے دوبارہ کوشش کریں۔",
        "en": "Please check your farm and canal turn details and try again.",
    },
    "audio_not_found": {
        "ur": "آواز کا پیغام نہیں ملا۔ براہِ کرم نیا پلان بنا کر دوبارہ سنیں۔",
        "en": "That voice note was not found. Please generate a fresh plan to play it.",
    },
    "invalid_audio_name": {
        "ur": "آواز کی فائل کا نام درست نہیں ہے۔ براہِ کرم ایپ کے اسپیکر بٹن سے دوبارہ چلائیں۔",
        "en": "That audio link is invalid. Please tap the speaker button in the app again.",
    },
    "server": {
        "ur": "اس وقت موسم یا پلان حاصل کرنے میں دشواری ہے، براہِ کرم ایک منٹ بعد دوبارہ کوشش کریں۔",
        "en": "We could not load your plan right now. Please wait a moment and try again.",
    },
}


def _normalize_lang(lang: str | None) -> str:
    if lang and lang.strip().lower().startswith("en"):
        return "en"
    return "ur"


def _lang_dir(lang_key: str) -> str:
    return "ltr" if lang_key == "en" else "rtl"


async def _detect_request_lang(request: Request) -> str:
    """Detect language ('ur' default, 'en' supported) from ?lang=, JSON body, or Accept-Language."""
    q_lang = request.query_params.get("lang") or request.query_params.get("language")
    if q_lang:
        return _normalize_lang(q_lang)
    try:
        body = await request.json()
        if isinstance(body, dict) and body.get("language"):
            return _normalize_lang(str(body.get("language")))
    except Exception:
        pass
    accept = request.headers.get("accept-language", "")
    if accept.strip().lower().startswith("en"):
        return "en"
    return "ur"


def _bilingual_error_response(status_code: int, error_key: str, lang_key: str) -> JSONResponse:
    pair = BILINGUAL_ERRORS.get(error_key, BILINGUAL_ERRORS["server"])
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "error",
            "language": lang_key,
            "dir": _lang_dir(lang_key),
            "error": pair[lang_key],
            "errors": pair,
        },
    )


@app.exception_handler(RequestValidationError)
async def handle_validation_error(request: Request, _exc: RequestValidationError) -> JSONResponse:
    lang_key = await _detect_request_lang(request)
    return _bilingual_error_response(422, "validation", lang_key)


@app.exception_handler(HTTPException)
async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
    lang_key = await _detect_request_lang(request)
    key = str(exc.detail) if str(exc.detail) in BILINGUAL_ERRORS else "server"
    return _bilingual_error_response(exc.status_code, key, lang_key)


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, _exc: Exception) -> JSONResponse:
    lang_key = await _detect_request_lang(request)
    return _bilingual_error_response(500, "server", lang_key)


class PlanRequest(BaseModel):
    farm_id: str = Field(default="demo-sahiwal")
    latitude: float = Field(default=30.6682, ge=-90.0, le=90.0)
    longitude: float = Field(default=73.1114, ge=-180.0, le=180.0)
    crop: str = Field(default="wheat", min_length=1)
    growth_stage: str = Field(default="vegetative", min_length=1)
    soil_water_mm: float = Field(default=40.0, ge=0.0)
    soil_type: str = Field(default="loam")
    pump_type: str = Field(default="diesel")
    language: str = Field(default="ur")
    turn_day: str | None = Field(default=None)
    turn_start_time: str | None = Field(default=None)
    turn_duration_hours: float | None = Field(default=None, gt=0.0)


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


def _public_base_url(request: Request) -> str:
    """Build external base URL, honoring Cloud Run's x-forwarded-proto=https header."""
    base = str(request.base_url).rstrip("/")
    forwarded_proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    if forwarded_proto == "https" and base.startswith("http://"):
        base = "https://" + base.removeprefix("http://")
    return base


def _resolve_audio_url(base_url: str, filename: str, audio_source: str) -> str | None:
    """Return public audio URL, or None in live mode if TTS fell back to silent placeholder."""
    if not is_mock_ai() and audio_source.startswith("placeholder_wav"):
        return None
    return f"{base_url}/audio/{filename}"


async def _handle_plan(payload: PlanRequest, request: Request) -> dict:
    has_turn_update = bool(
        payload.turn_day and payload.turn_start_time and payload.turn_duration_hours
    )
    cache_key = _plan_cache_key(payload)
    lang_key = _normalize_lang(payload.language or request.query_params.get("lang"))
    direction = _lang_dir(lang_key)
    base_url = _public_base_url(request)

    if not has_turn_update and cache_key in _PLAN_CACHE:
        cached_plan = _PLAN_CACHE[cache_key]
        chosen_msg = cached_plan["messages"][lang_key]
        chosen_reason = cached_plan["reasons"][lang_key]
        tts = synthesize_voice(text=chosen_msg, language=lang_key)
        return {
            **cached_plan,
            "language": lang_key,
            "dir": direction,
            "reason": chosen_reason,
            "message": chosen_msg,
            "audio_url": _resolve_audio_url(base_url, tts["filename"], tts["audio_source"]),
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
        reason=coord["reasons"]["en"],
        reason_ur=coord["reasons"]["ur"],
        crop=payload.crop,
        pump_type=payload.pump_type,
        recommended_hours=coord["recommended_hours"],
        language=lang_key,
    )

    core_plan = {
        "farm_id": payload.farm_id,
        "verdict": coord["verdict"],
        "reasons": coord["reasons"],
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
        "dir": direction,
        "reason": coord["reasons"][lang_key],
        "message": alert["message"],
        "audio_url": _resolve_audio_url(
            base_url, alert["audio"]["filename"], alert["audio"]["audio_source"]
        ),
        "audio_source": alert["audio"]["audio_source"],
        "mock_ai": is_mock_ai(),
        "cached": False,
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class SpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=600)
    language: str = Field(default="ur")


@app.post("/speak")
def speak(payload: SpeakRequest, request: Request) -> dict:
    """Read any short app text aloud with the same Google voice as the alert.

    Laptops (Windows) have no Urdu voice, so the app's Listen buttons call this
    instead of staying silent. Clips are cached on disk by text, so each line
    is synthesized once. A sync def: FastAPI runs it in a worker thread.
    """
    lang_key = _normalize_lang(payload.language)
    tts = synthesize_voice(text=payload.text.strip(), language=lang_key)
    return {
        "audio_url": _resolve_audio_url(_public_base_url(request), tts["filename"], tts["audio_source"]),
        "audio_source": tts["audio_source"],
    }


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
        raise HTTPException(status_code=400, detail="invalid_audio_name")
    file_path = AUDIO_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="audio_not_found")
    media_type = "audio/mpeg" if filename.endswith(".mp3") else "audio/wav"
    return FileResponse(path=file_path, media_type=media_type)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))
