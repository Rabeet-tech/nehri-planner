import hashlib
import io
import json
import os
import time
import wave
from pathlib import Path

from google.adk.agents import Agent
from google.adk.runners import InMemoryRunner
from google.genai import types

AUDIO_DIR = Path(__file__).resolve().parent.parent / "audio_cache"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)


def is_mock_ai() -> bool:
    """Return True when USE_MOCK_AI=TRUE (default locally) or GEMINI_ENABLED=false."""
    use_mock = os.environ.get("USE_MOCK_AI", "TRUE").strip().lower() in {"1", "true", "yes"}
    gemini_enabled = os.environ.get("GEMINI_ENABLED", "true").strip().lower() in {
        "1",
        "true",
        "yes",
    }
    return use_mock or not gemini_enabled


def calculate_pump_saving(
    verdict: str,
    pump_type: str = "diesel",
    recommended_hours: float = 0.0,
    typical_run_hours: float = 3.0,
) -> dict:
    """Calculate rupees, fuel/electricity, and groundwater saved by pump type.

    Args:
        verdict: One of 'water tonight', 'skip', or 'wait for canal turn'.
        pump_type: 'diesel', 'electric' (or 'grid'), or 'solar'.
        recommended_hours: Hours to run tubewell when verdict is 'water tonight'.
        typical_run_hours: Standard tubewell run length (default 3.0 hours).

    Returns:
        Dictionary with pkr, litres, kwh, water_litres, and estimated_run_cost_pkr.
    """
    kind = pump_type.strip().lower()
    if kind == "grid":
        kind = "electric"
    if kind not in {"diesel", "electric", "solar"}:
        kind = "diesel"

    if verdict in {"skip", "wait for canal turn"}:
        hours_saved = float(typical_run_hours)
        hours_to_run = 0.0
    else:
        hours_to_run = float(recommended_hours or typical_run_hours)
        hours_saved = max(0.0, float(typical_run_hours) - hours_to_run)

    # Punjab farm defaults (matching PROJECT_CONTEXT.md & Part 7 example: 3h diesel = PKR 4,500)
    litres_per_hr = 5.0
    diesel_pkr_per_litre = 300.0
    kwh_per_hr = 15.0
    grid_pkr_per_kwh = 55.0
    water_litres_per_hr = 50_000

    if kind == "diesel":
        litres = round(hours_saved * litres_per_hr, 1)
        pkr = round(litres * diesel_pkr_per_litre)
        run_cost_pkr = round(hours_to_run * litres_per_hr * diesel_pkr_per_litre)
        kwh = 0.0
    elif kind == "electric":
        kwh = round(hours_saved * kwh_per_hr, 1)
        pkr = round(kwh * grid_pkr_per_kwh)
        run_cost_pkr = round(hours_to_run * kwh_per_hr * grid_pkr_per_kwh)
        litres = 0.0
    else:  # solar
        pkr = 0
        litres = 0.0
        kwh = 0.0
        run_cost_pkr = 0

    water_litres = round(hours_saved * water_litres_per_hr)

    return {
        "pump_type": kind,
        "hours_saved": round(hours_saved, 1),
        "hours_to_run": round(hours_to_run, 1),
        "pkr": pkr,
        "litres": litres,
        "kwh": kwh,
        "water_litres": water_litres,
        "water_m3": round(water_litres / 1000.0, 1),
        "estimated_run_cost_pkr": run_cost_pkr,
    }


def _fallback_bilingual_messages(
    verdict: str,
    reason: str,
    saving: dict,
) -> dict[str, str]:
    """Build respectful Urdu + clear English alert strings with pump-aware savings."""
    pump = saving["pump_type"]
    pkr = f"{saving['pkr']:,}"
    litres = f"{saving['litres']:g}"
    kwh = f"{saving['kwh']:g}"
    water_l = f"{saving['water_litres']:,}"
    hours = f"{saving['hours_to_run']:g}"
    run_cost = f"{saving['estimated_run_cost_pkr']:,}"

    if pump == "diesel":
        save_en = f"saving you PKR {pkr} ({litres} litres of diesel)"
        save_ur = f"جس سے آپ کے {pkr} روپے ({litres} لیٹر ڈیزل) بچیں گے"
    elif pump == "electric":
        save_en = f"saving you PKR {pkr} ({kwh} electricity units)"
        save_ur = f"جس سے آپ کے {pkr} روپے ({kwh} بجلی کے یونٹ) بچیں گے"
    else:
        save_en = f"saving {water_l} litres of groundwater"
        save_ur = f"جس سے زیرِ زمین {water_l} لیٹر پانی کی بچت ہوگی"

    if verdict == "skip":
        return {
            "en": f"Skip your tubewell run tonight. Rain is expected before your canal turn, {save_en}.",
            "ur": f"آج رات ٹیوب ویل نہ چلائیں۔ آپ کی نہری واری سے پہلے بارش کا امکان ہے، {save_ur}۔",
        }
    if verdict == "wait for canal turn":
        return {
            "en": f"Do not run your tubewell tonight. Soil moisture is enough until your canal turn, {save_en}.",
            "ur": f"آج رات ٹیوب ویل نہ چلائیں۔ آپ کی نہری واری تک کھیت میں وتر کافی ہے، {save_ur}۔",
        }

    # verdict == "water tonight"
    if saving["pkr"] > 0:
        return {
            "en": (
                f"Run your tubewell for {hours} hours tonight. {reason} "
                f"Running {hours} hours instead of a full run still saves PKR {pkr}."
            ),
            "ur": (
                f"آج رات ٹیوب ویل {hours} گھنٹے چلائیں۔ نہری واری سے پہلے فصل کو پانی لگانا ضروری ہے، "
                f"مختصر آبپاشی سے پھر بھی آپ کے {pkr} روپے بچیں گے۔"
            ),
        }
    cost_note_en = f" (estimated cost: PKR {run_cost})" if saving["estimated_run_cost_pkr"] > 0 else ""
    cost_note_ur = f" (تخمینی خرچ {run_cost} روپے)" if saving["estimated_run_cost_pkr"] > 0 else ""
    return {
        "en": f"Run your tubewell for {hours} hours tonight. {reason}{cost_note_en}",
        "ur": f"آج رات ٹیوب ویل {hours} گھنٹے چلائیں۔ نہری واری سے پہلے فصل کو پانی لگانا ضروری ہے{cost_note_ur}۔",
    }


def _write_silent_wav(path: Path, duration_sec: float = 1.0, sample_rate: int = 16000) -> None:
    """Create a tiny valid WAV placeholder when Cloud TTS billing is unavailable offline."""
    buf = io.BytesIO()
    num_samples = int(duration_sec * sample_rate)
    with wave.open(buf, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(b"\x00\x00" * num_samples)
    path.write_bytes(buf.getvalue())


def synthesize_voice(text: str, language: str = "ur") -> dict:
    """Convert alert text to speech with Google Cloud Text-to-Speech and cache on disk.

    Args:
        text: Spoken alert text in Urdu or English.
        language: 'ur' (default) or 'en'.

    Returns:
        Dictionary with filename, cached flag, voice_name, and audio_source.
    """
    lang_key = "en" if language.strip().lower().startswith("en") else "ur"
    if lang_key == "ur":
        language_code = os.environ.get("TTS_LANG_UR", "ur-IN")
        voice_name = os.environ.get("TTS_VOICE_UR", "ur-IN-Standard-A")
    else:
        language_code = os.environ.get("TTS_LANG_EN", "en-US")
        voice_name = os.environ.get("TTS_VOICE_EN", "en-US-Standard-C")

    digest = hashlib.sha256(f"{lang_key}:{voice_name}:{text}".encode("utf-8")).hexdigest()[:20]
    mp3_name = f"{digest}.mp3"
    mp3_path = AUDIO_DIR / mp3_name

    # Never synthesize the same audio twice (Part 7 & Section 8 cost rule).
    if mp3_path.exists() and mp3_path.stat().st_size > 0:
        return {
            "filename": mp3_name,
            "cached": True,
            "voice": voice_name,
            "audio_source": "google_cloud_tts",
        }

    tts_enabled = (
        not is_mock_ai()
        and os.environ.get("TTS_ENABLED", "true").strip().lower() in {"1", "true", "yes"}
    )
    if tts_enabled:
        try:
            from google.cloud import texttospeech

            client = texttospeech.TextToSpeechClient()
            synthesis_input = texttospeech.SynthesisInput(text=text)
            voice = texttospeech.VoiceSelectionParams(
                language_code=language_code,
                name=voice_name,
            )
            audio_config = texttospeech.AudioConfig(
                audio_encoding=texttospeech.AudioEncoding.MP3,
                speaking_rate=0.95,
            )
            response = client.synthesize_speech(
                input=synthesis_input,
                voice=voice,
                audio_config=audio_config,
            )
            mp3_path.write_bytes(response.audio_content)
            return {
                "filename": mp3_name,
                "cached": False,
                "voice": voice_name,
                "audio_source": "google_cloud_tts",
            }
        except Exception as exc:
            fallback_reason = type(exc).__name__
    else:
        fallback_reason = "USE_MOCK_AI=TRUE" if is_mock_ai() else "TTS_ENABLED=false"

    # Separate filename so real Cloud TTS replaces it automatically once billing opens.
    placeholder_name = f"placeholder_{digest}.wav"
    placeholder_path = AUDIO_DIR / placeholder_name
    cached_placeholder = placeholder_path.exists()
    if not cached_placeholder:
        _write_silent_wav(placeholder_path)

    return {
        "filename": placeholder_name,
        "cached": cached_placeholder,
        "voice": voice_name,
        "audio_source": f"placeholder_wav ({fallback_reason})",
    }


action_alert_agent = Agent(
    name="action_alert_agent",
    model=os.environ.get(
        "GEMINI_FLASH_LITE_MODEL",
        os.environ.get("GEMINI_MODEL", "gemini-2.5-flash-lite"),
    ),
    description="Turns an irrigation verdict into a short Urdu & English farmer alert with pump savings and voice audio.",
    instruction=(
        "You are the Action & Alert specialist for Nehri Planner. "
        "Given the irrigation verdict, reason, crop, and pump saving numbers, write a short, warm, "
        "plain-spoken alert in BOTH Urdu ('ur', respectful آپ, Western digits, روپے for money) "
        "and English ('en', PKR for money) in a single JSON object: {\"ur\": \"...\", \"en\": \"...\"}. "
        "Keep each alert to 1-2 short sentences with one action, one plain reason, and one saving number. "
        "Never include model probabilities or advise skipping a canal turn."
    ),
    tools=[calculate_pump_saving, synthesize_voice],
)


def _extract_bilingual_json(text: str) -> dict[str, str] | None:
    cleaned = text.strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        data = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError:
        return None
    ur = str(data.get("ur", "")).strip()
    en = str(data.get("en", "")).strip()
    if ur and en:
        return {"ur": ur, "en": en}
    return None


async def build_action_alert(
    *,
    verdict: str,
    reason: str,
    crop: str,
    pump_type: str = "diesel",
    recommended_hours: float = 0.0,
    language: str = "ur",
) -> dict:
    """Compute pump savings, generate {ur, en} alert messages, and synthesize audio."""
    t0 = time.perf_counter()
    saving = calculate_pump_saving(
        verdict=verdict,
        pump_type=pump_type,
        recommended_hours=recommended_hours,
    )
    messages = _fallback_bilingual_messages(verdict=verdict, reason=reason, saving=saving)

    if not is_mock_ai():
        prompt = (
            f"Verdict: {verdict}\n"
            f"Crop: {crop}\n"
            f"Reason: {reason}\n"
            f"Pump saving details: {json.dumps(saving)}\n"
            'Return ONLY JSON: {"ur": "...", "en": "..."}'
        )
        try:
            runner = InMemoryRunner(agent=action_alert_agent, app_name="nehri_alert")
            session = await runner.session_service.create_session(
                app_name="nehri_alert", user_id="alert"
            )
            msg = types.Content(role="user", parts=[types.Part.from_text(text=prompt)])
            final_text = ""
            async for event in runner.run_async(
                user_id="alert", session_id=session.id, new_message=msg
            ):
                if event.is_final_response() and event.content and event.content.parts:
                    final_text = "".join(
                        p.text for p in event.content.parts if getattr(p, "text", None)
                    )
            parsed = _extract_bilingual_json(final_text)
            if parsed:
                messages = parsed
        except Exception:
            pass

    lang_key = "en" if language.strip().lower().startswith("en") else "ur"
    chosen_message = messages[lang_key]
    tts_result = synthesize_voice(text=chosen_message, language=lang_key)
    elapsed_ms = round((time.perf_counter() - t0) * 1000)

    return {
        "language": lang_key,
        "message": chosen_message,
        "messages": messages,
        "saving": saving,
        "audio": tts_result,
        "trace_entry": {
            "agent": "action_alert_agent",
            "summary": f"Built {lang_key.upper()} alert + {saving['pump_type']} saving + TTS audio",
            "finding": f"Saved PKR {saving['pkr']:,}; audio={tts_result['audio_source']}",
            "ms": elapsed_ms,
        },
    }
