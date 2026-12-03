import asyncio
import json
import math
import os
import time
from datetime import datetime

from google.adk.agents import Agent
from google.adk.runners import InMemoryRunner
from google.adk.tools.agent_tool import AgentTool
from google.genai import types

from .action_alert import action_alert_agent, is_mock_ai
from .crop_water_need import check_crop_water_need, crop_water_need_agent
from .schedule_weather import (
    PKT,
    get_forecast,
    get_turns,
    save_turn,
    schedule_weather_agent,
)

VALID_VERDICTS = {"water tonight", "skip", "wait for canal turn"}

_ACTION_TO_VERDICT = {
    "water_tonight": "water tonight",
    "skip": "skip",
    "wait_for_canal_turn": "wait for canal turn",
}

root_agent = Agent(
    name="nehri_planner_agent",
    model=os.environ.get("GEMINI_MODEL", "gemini-3.8-flash"),
    description="Coordinator agent that runs Schedule & Weather, then Crop Water-Need, and returns one irrigation verdict.",
    instruction=(
        "You are Nehri, the root coordinator for Nehri Planner. "
        "If Schedule & Weather and Crop Water-Need tool findings are already provided in the prompt, "
        "use those exact findings directly without calling tools again; otherwise call "
        "schedule_weather_agent first and crop_water_need_agent second.\n"
        "Return ONLY a JSON object with these keys:\n"
        '   - "verdict": must be exactly one of "water tonight", "skip", or "wait for canal turn"\n'
        '   - "reason_ur": one short, plain Urdu sentence explaining why (respectful آپ, Western digits)\n'
        '   - "reason_en": one short, plain English sentence explaining why\n'
        "Follow the Crop Water-Need suggested_action unless there is a safety conflict. "
        "No model scores; never advise skipping a canal turn; a critical growth stage beats a saving."
    ),
    tools=[
        AgentTool(agent=schedule_weather_agent),
        AgentTool(agent=crop_water_need_agent),
        AgentTool(agent=action_alert_agent),
    ],
)


def _extract_json_verdict(text: str) -> dict | None:
    """Parse {"verdict": ..., "reason_ur": ..., "reason_en": ...} from an LLM reply if valid."""
    cleaned = text.strip()
    if "```" in cleaned:
        parts = cleaned.split("```")
        for part in parts:
            candidate = part.removeprefix("json").strip()
            if candidate.startswith("{") and candidate.endswith("}"):
                cleaned = candidate
                break
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError:
        return None
    verdict = str(parsed.get("verdict", "")).strip().lower()
    reason_en = str(parsed.get("reason_en") or parsed.get("reason") or "").strip()
    reason_ur = str(parsed.get("reason_ur") or "").strip()
    if verdict in VALID_VERDICTS and reason_en:
        return {
            "verdict": verdict,
            "reason": " ".join(reason_en.splitlines()),
            "reason_ur": " ".join(reason_ur.splitlines()) if reason_ur else None,
        }
    return None


async def run_coordinator(
    *,
    farm_id: str = "demo-sahiwal",
    latitude: float = 30.6682,
    longitude: float = 73.1114,
    crop: str = "wheat",
    growth_stage: str = "vegetative",
    soil_water_mm: float = 40.0,
    soil_type: str = "loam",
    turn_day: str | None = None,
    turn_start_time: str | None = None,
    turn_duration_hours: float | None = None,
    forecast_override: list[dict] | None = None,
) -> dict:
    """Run Schedule & Weather -> Crop Water-Need -> Coordinator verdict + trace."""
    trace: list[dict] = []

    # Step 1: Schedule & Weather (deterministic tools)
    t0 = time.perf_counter()
    if turn_day and turn_start_time and turn_duration_hours:
        save_turn(
            day=turn_day,
            start_time=turn_start_time,
            duration_hours=turn_duration_hours,
            farm_id=farm_id,
        )
    turns_info = get_turns(farm_id=farm_id)
    if not turns_info["next_turn"]:
        turns_info = get_turns(farm_id="demo-sahiwal")
    next_turn = turns_info["next_turn"]

    now_pkt = datetime.now(PKT)
    if next_turn and next_turn.get("next_turn_at"):
        next_dt = datetime.fromisoformat(next_turn["next_turn_at"])
        days_until_turn = max(1, math.ceil((next_dt - now_pkt).total_seconds() / 86400))
    else:
        days_until_turn = 3

    if forecast_override is not None:
        daily = forecast_override
    else:
        forecast = get_forecast(latitude=latitude, longitude=longitude)
        daily = forecast["daily"]

    sw_ms = round((time.perf_counter() - t0) * 1000)
    rain_ahead = round(
        sum(
            float(d.get("rainMm") or 0.0)
            for d in daily[:days_until_turn]
            if float(d.get("rainProb") or 0.0) >= 50
        ),
        1,
    )
    trace.append(
        {
            "agent": "schedule_weather_agent",
            "summary": "Checked next canal turn and 7-day Open-Meteo forecast",
            "finding": (
                f"Next turn in {days_until_turn} day(s) "
                f"({next_turn['day']} {next_turn['start_time']}); likely rain before turn: {rain_ahead} mm."
            ),
            "ms": sw_ms,
        }
    )

    # Step 2: Crop Water-Need (deterministic tool)
    t1 = time.perf_counter()
    water_need = check_crop_water_need(
        crop=crop,
        growth_stage=growth_stage,
        soil_water_mm=soil_water_mm,
        forecast_daily=daily,
        days_until_next_turn=days_until_turn,
        soil_type=soil_type,
    )
    cw_ms = round((time.perf_counter() - t1) * 1000)
    trace.append(
        {
            "agent": "crop_water_need_agent",
            "summary": f"Assessed {crop} ({growth_stage}) water balance",
            "finding": water_need["reason"],
            "ms": cw_ms,
        }
    )

    fallback_verdict = _ACTION_TO_VERDICT.get(
        water_need["suggested_action"], "wait for canal turn"
    )
    reasons = dict(water_need["reasons"])
    verdict = fallback_verdict
    reason = reasons["en"]
    mode = "mock_ai" if is_mock_ai() else "deterministic_fallback"

    if not is_mock_ai() and forecast_override is None:
        t2 = time.perf_counter()
        prompt = (
            f"Farm '{farm_id}' at lat={latitude}, lng={longitude}.\n"
            f"Schedule & Weather finding: Next canal turn is {next_turn['day']} at {next_turn['start_time']} "
            f"(in {days_until_turn} day(s)), likely rain before turn: {rain_ahead} mm.\n"
            f"Crop Water-Need finding: {json.dumps(water_need, ensure_ascii=False)}\n"
            "Synthesize these findings directly (do not re-call tools) and return ONLY JSON "
            'with "verdict", "reason_ur", and "reason_en".'
        )
        try:
            runner = InMemoryRunner(agent=root_agent, app_name="nehri_planner")
            session = await runner.session_service.create_session(
                app_name="nehri_planner", user_id=farm_id
            )
            msg = types.Content(role="user", parts=[types.Part.from_text(text=prompt)])
            final_text = ""
            async for event in runner.run_async(
                user_id=farm_id, session_id=session.id, new_message=msg
            ):
                if event.is_final_response() and event.content and event.content.parts:
                    final_text = "".join(
                        p.text for p in event.content.parts if getattr(p, "text", None)
                    )
            parsed = _extract_json_verdict(final_text)
            coord_ms = round((time.perf_counter() - t2) * 1000)
            if parsed:
                verdict = parsed["verdict"]
                reason = parsed["reason"]
                reasons["en"] = reason
                if parsed.get("reason_ur"):
                    reasons["ur"] = parsed["reason_ur"]
                mode = "adk_vertex_ai"
                trace.append(
                    {
                        "agent": "nehri_planner_agent",
                        "summary": "Coordinator merged sub-agent results via Vertex AI",
                        "finding": f"{verdict}: {reason}",
                        "ms": coord_ms,
                    }
                )
            else:
                trace.append(
                    {
                        "agent": "nehri_planner_agent",
                        "summary": "Coordinator used tool verdict (unstructured LLM reply)",
                        "finding": f"{verdict}: {reason}",
                        "ms": coord_ms,
                    }
                )
        except Exception as exc:
            coord_ms = round((time.perf_counter() - t2) * 1000)
            trace.append(
                {
                    "agent": "nehri_planner_agent",
                    "summary": f"Coordinator used tool verdict (Vertex AI unavailable: {type(exc).__name__})",
                    "finding": f"{verdict}: {reason}",
                    "ms": coord_ms,
                }
            )
    else:
        trace.append(
            {
                "agent": "nehri_planner_agent",
                "summary": "Coordinator merged sub-agent tool results (USE_MOCK_AI=TRUE)",
                "finding": f"{verdict}: {reason}",
                "ms": 0,
            }
        )

    return {
        "verdict": verdict,
        "reason": reason,
        "reasons": reasons,
        "recommended_hours": water_need["recommended_hours"],
        "days_until_next_turn": days_until_turn,
        "next_turn": next_turn,
        "water_need": water_need,
        "trace": trace,
        "mode": mode,
    }


def run_coordinator_sync(**kwargs) -> dict:
    """Synchronous helper for scripts and quick local tests."""
    return asyncio.run(run_coordinator(**kwargs))
