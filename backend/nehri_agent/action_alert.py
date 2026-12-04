import base64
import hashlib
import io
import json
import os
import time
import wave
from pathlib import Path

from google import genai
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
    """Calculate rupees, fuel/electricity, and groundwater saved by pump type."""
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

    # Matches frontend lib/pump.ts: 3 h * 5 L/h * Rs 300 = Rs 4,500 / 15 L diesel.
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
    reason_en: str,
    saving: dict,
    reason_ur: str | None = None,
) -> dict[str, str]:
    """Build natural farmer-Urdu + English alerts.

    Rule from frontend lib/api.ts: first sentence MUST be a clean headline with no
    decimal dots, ending in '۔' (Urdu) or '.' (English), followed by the reason & saving.
    """
    pump = saving["pump_type"]
    pkr = f"{saving['pkr']:,}"
    litres = f"{saving['litres']:g}"
    kwh = f"{saving['kwh']:g}"
    water_l = f"{saving['water_litres']:,}"
    hours = f"{saving['hours_to_run']:g}"
    run_cost = f"{saving['estimated_run_cost_pkr']:,}"

    if pump == "diesel":
        save_en = f"saving you Rs {pkr} and {litres} L of diesel"
        save_ur = f"جس سے آپ کے {pkr} روپے اور {litres} لیٹر ڈیزل کی بچت ہوگی"
    elif pump == "electric":
        save_en = f"saving you Rs {pkr} and {kwh} electricity units"
        save_ur = f"جس سے آپ کے {pkr} روپے اور {kwh} بجلی کے یونٹ بچیں گے"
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
            "en": f"No tubewell run is needed tonight. Soil moisture is enough until your canal turn, {save_en}.",
            "ur": f"آج پانی لگانے کی ضرورت نہیں ہے۔ آپ کی نہری واری تک کھیت میں وتر کافی ہے، {save_ur}۔",
        }

    # verdict == "water tonight" — headline first (no decimal dot in sentence 1!)
    ur_why = reason_ur or "نہری واری سے پہلے زمین میں وتر کم ہو جائے گا۔"
    if saving["pkr"] > 0:
        return {
            "en": (
                f"Run your tubewell tonight. Water for {hours} hours — {reason_en} "
                f"A shorter run still saves Rs {pkr}."
            ),
            "ur": (
                f"آج رات فصل کو پانی لگائیں۔ ٹیوب ویل {hours} گھنٹے چلائیں — {ur_why} "
                f"مختصر آبپاشی سے پھر بھی آپ کے {pkr} روپے بچیں گے۔"
            ),
        }
    cost_en = f" Estimated fuel cost is Rs {run_cost}." if saving["estimated_run_cost_pkr"] > 0 else ""
    cost_ur = f" تخمینی خرچ {run_cost} روپے ہے۔" if saving["estimated_run_cost_pkr"] > 0 else ""
    return {
        "en": f"Run your tubewell tonight. Water for {hours} hours — {reason_en}{cost_en}",
        "ur": f"آج رات فصل کو پانی لگائیں۔ ٹیوب ویل {hours} گھنٹے چلائیں — {ur_why}{cost_ur}",
    }


def _pcm_to_wav_bytes(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
    """Wrap raw 16-bit mono PCM bytes from Gemini TTS in a standard WAV header."""
    if pcm_bytes[:4] == b"RIFF":
        return pcm_bytes
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm_bytes)
    return buf.getvalue()


def _write_silent_wav(path: Path, duration_sec: float = 1.0, sample_rate: int = 16000) -> None:
    """Create a tiny valid WAV placeholder when running in mock mode."""
    num_samples = int(duration_sec * sample_rate)
    path.write_bytes(_pcm_to_wav_bytes(b"\x00\x00" * num_samples, sample_rate=sample_rate))


def _try_gemini_tts(text: str, lang_key: str, digest: str) -> dict | None:
    """Try Eshal's Gemini TTS setup (Cruz friendly voice) via Vertex AI."""
    project = os.environ.get("GOOGLE_CLOUD_PROJECT", "nehri-planner")
    preferred_model = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
    models_to_try = [preferred_model]
    if "gemini-2.5-flash-tts" not in models_to_try:
        models_to_try.append("gemini-2.5-flash-tts")

    preferred_voice = os.environ.get("GEMINI_TTS_VOICE", "Cruz")
    voices_to_try = [preferred_voice, "Aoede"] if preferred_voice != "Aoede" else ["Aoede"]
    locations = [os.environ.get("GEMINI_TTS_LOCATION", "global")]

    # Send ONLY the words to speak. A style instruction in `contents` ("Read this
    # warmly...") is sometimes spoken aloud by the TTS model before the alert.

    for loc in dict.fromkeys(locations):
        try:
            client = genai.Client(vertexai=True, project=project, location=loc)
        except Exception:
            continue
        for model_id in models_to_try:
            for voice_name in voices_to_try:
                try:
                    resp = client.models.generate_content(
                        model=model_id,
                        contents=text,
                        config=types.GenerateContentConfig(
                            response_modalities=["AUDIO"],
                            speech_config=types.SpeechConfig(
                                voice_config=types.VoiceConfig(
                                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                        voice_name=voice_name
                                    )
                                )
                            ),
                        ),
                    )
                    for part in resp.parts or []:
                        inline = getattr(part, "inline_data", None)
                        if inline and inline.data:
                            raw = inline.data
                            if isinstance(raw, str):
                                raw = base64.b64decode(raw)
                            mime = (inline.mime_type or "").lower()
                            if "mpeg" in mime or "mp3" in mime:
                                fname = f"{digest}.mp3"
                                (AUDIO_DIR / fname).write_bytes(raw)
                            else:
                                fname = f"{digest}.wav"
                                (AUDIO_DIR / fname).write_bytes(_pcm_to_wav_bytes(raw, 24000))
                            return {
                                "filename": fname,
                                "cached": False,
                                "voice": voice_name,
                                "audio_source": f"gemini_tts ({model_id}/{voice_name})",
                            }
                except Exception:
                    continue
    return None


def _try_cloud_tts_mp3(text: str, lang_key: str, digest: str) -> dict | None:
    """Fallback to Google Cloud Text-to-Speech producing a standard MP3."""
    from google.cloud import texttospeech

    if lang_key == "ur":
        language_code = os.environ.get("TTS_LANG_UR", "ur-IN")
        voices = [os.environ.get("TTS_VOICE_UR", "ur-IN-Wavenet-A"), "ur-IN-Standard-A"]
    else:
        language_code = os.environ.get("TTS_LANG_EN", "en-US")
        voices = [os.environ.get("TTS_VOICE_EN", "en-US-Wavenet-C"), "en-US-Standard-C"]

    client = texttospeech.TextToSpeechClient()
    synthesis_input = texttospeech.SynthesisInput(text=text)
    audio_config = texttospeech.AudioConfig(
        audio_encoding=texttospeech.AudioEncoding.MP3,
        speaking_rate=0.95,
    )
    for voice_name in dict.fromkeys(voices):
        try:
            voice = texttospeech.VoiceSelectionParams(
                language_code=language_code,
                name=voice_name,
            )
            response = client.synthesize_speech(
                input=synthesis_input,
                voice=voice,
                audio_config=audio_config,
            )
            mp3_name = f"{digest}.mp3"
            (AUDIO_DIR / mp3_name).write_bytes(response.audio_content)
            return {
                "filename": mp3_name,
                "cached": False,
                "voice": voice_name,
                "audio_source": f"google_cloud_tts ({voice_name})",
            }
        except Exception:
            continue
    return None


def synthesize_voice(text: str, language: str = "ur") -> dict:
    """Convert alert text to speech (cached on disk so nothing is synthesized twice)."""
    lang_key = "en" if language.strip().lower().startswith("en") else "ur"
    voice_tag = os.environ.get("GEMINI_TTS_VOICE", "Cruz")
    # "v2": clips made before the spoken-instruction fix must never be reused.
    digest = hashlib.sha256(f"v2:{lang_key}:{voice_tag}:{text}".encode("utf-8")).hexdigest()[:20]

    # Return cached real audio (.mp3 or .wav) immediately if already generated.
    for ext in (".mp3", ".wav"):
        cached_path = AUDIO_DIR / f"{digest}{ext}"
        if cached_path.exists() and cached_path.stat().st_size > 0:
            return {
                "filename": cached_path.name,
                "cached": True,
                "voice": voice_tag,
                "audio_source": "cached_tts",
            }

    tts_enabled = (
        not is_mock_ai()
        and os.environ.get("TTS_ENABLED", "true").strip().lower() in {"1", "true", "yes"}
    )
    if tts_enabled:
        # 1. Try Cloud TTS MP3 first if TTS_PROVIDER=cloud_tts, else try Eshal's Gemini TTS first then Cloud TTS MP3.
        prefer_cloud_mp3 = os.environ.get("TTS_PROVIDER", "auto").strip().lower() == "cloud_tts"
        if prefer_cloud_mp3:
            res = _try_cloud_tts_mp3(text, lang_key, digest) or _try_gemini_tts(
                text, lang_key, digest
            )
        else:
            res = _try_gemini_tts(text, lang_key, digest) or _try_cloud_tts_mp3(
                text, lang_key, digest
            )
        if res is not None:
            return res
        fallback_reason = "tts_unavailable"
    else:
        fallback_reason = "USE_MOCK_AI=TRUE" if is_mock_ai() else "TTS_ENABLED=false"

    placeholder_name = f"placeholder_{digest}.wav"
    placeholder_path = AUDIO_DIR / placeholder_name
    cached_placeholder = placeholder_path.exists()
    if not cached_placeholder:
        _write_silent_wav(placeholder_path)

    return {
        "filename": placeholder_name,
        "cached": cached_placeholder,
        "voice": voice_tag,
        "audio_source": f"placeholder_wav ({fallback_reason})",
    }


action_alert_agent = Agent(
    name="action_alert_agent",
    model=os.environ.get(
        "GEMINI_FLASH_LITE_MODEL",
        os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    ),
    description="Turns an irrigation verdict into a short Urdu & English farmer alert with pump savings and voice audio.",
    instruction=(
        "You are the Action & Alert specialist for Nehri Planner. "
        "Given the irrigation verdict, reason, crop, and pump saving numbers, write a short, natural "
        "farmer alert in BOTH Urdu ('ur', respectful آپ, Western digits, روپے for money) "
        "and English ('en', Rs for money) in a single JSON object: {\"ur\": \"...\", \"en\": \"...\"}. "
        "IMPORTANT FORMAT RULE: Sentence 1 MUST be a short headline with NO numbers or decimal dots, "
        "ending in '۔' (for Urdu) or '.' (for English). Sentence 2 gives the plain reason and exact saving "
        "(keep exact numbers, e.g. 4,500 روپے / Rs 4,500 and 15 لیٹر ڈیزل / 15 L diesel). "
        "Never include model probabilities or advise skipping a canal turn. "
        "Sentence 1 must be the given headline, copied EXACTLY. "
        "Use simple spoken village Urdu a farmer uses (e.g. پانی لگانا, وتر), not formal words like آبپاشی or موخر. "
        "Never say how many days are left until the canal turn (the app shows the exact countdown). "
        "Mention only rupees and diesel litres or electricity units, not litres of groundwater. "
        "At most 2 short sentences per language."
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
    reason_ur: str | None = None,
) -> dict:
    """Compute pump savings, generate {ur, en} alert messages, and synthesize audio."""
    t0 = time.perf_counter()
    saving = calculate_pump_saving(
        verdict=verdict,
        pump_type=pump_type,
        recommended_hours=recommended_hours,
    )
    messages = _fallback_bilingual_messages(
        verdict=verdict,
        reason_en=reason,
        saving=saving,
        reason_ur=reason_ur,
    )

    if not is_mock_ai():
        headline = {
            lang: messages[lang].split("۔" if lang == "ur" else ".")[0].strip()
            + ("۔" if lang == "ur" else ".")
            for lang in ("ur", "en")
        }
        prompt = (
            f"Headline (UR), copy exactly as sentence 1: {headline['ur']}\n"
            f"Headline (EN), copy exactly as sentence 1: {headline['en']}\n"
            f"Verdict: {verdict}\n"
            f"Crop: {crop}\n"
            f"Reason (EN): {reason}\n"
            f"Reason (UR): {reason_ur or ''}\n"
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
            # Keep Gemini's wording only if it kept our headline; otherwise the
            # deterministic message (same facts, known-good Urdu) is used.
            if parsed and all(parsed[k].startswith(headline[k][:-1]) for k in ("ur", "en")):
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
            "finding": f"Saved Rs {saving['pkr']:,}; audio={tts_result['audio_source']}",
            "ms": elapsed_ms,
        },
    }
