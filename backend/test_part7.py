"""Quick local test for Part 7 (Action & Alert agent, TTS audio, cache, and POST /plan)."""

import os
import sys

# Ensure Windows PowerShell prints Urdu script cleanly without encoding errors.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Keep GEMINI_ENABLED=false while hackathon billing is in backlog so local tests stay instant & free.
os.environ.setdefault("GEMINI_ENABLED", "false")

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

print("=== 1. POST /plan in Urdu (diesel pump) ===")
resp_ur = client.post(
    "/plan",
    json={
        "farm_id": "demo-sahiwal",
        "latitude": 30.6682,
        "longitude": 73.1114,
        "crop": "wheat",
        "growth_stage": "vegetative",
        "soil_water_mm": 45.0,
        "soil_type": "loam",
        "pump_type": "diesel",
        "language": "ur",
    },
)
plan_ur = resp_ur.json()
print("Status:   ", resp_ur.status_code)
print("Verdict:  ", plan_ur["verdict"])
print("Message:  ", plan_ur["message"])
print("Saving:   ", plan_ur["saving"])
print("Audio URL:", plan_ur["audio_url"])
print("Cached:   ", plan_ur["cached"])

print("\n=== 2. Repeat same POST /plan in English (checks plan cache!) ===")
resp_en = client.post(
    "/plan",
    json={
        "farm_id": "demo-sahiwal",
        "latitude": 30.6682,
        "longitude": 73.1114,
        "crop": "wheat",
        "growth_stage": "vegetative",
        "soil_water_mm": 45.0,
        "soil_type": "loam",
        "pump_type": "diesel",
        "language": "en",
    },
)
plan_en = resp_en.json()
print("Verdict:  ", plan_en["verdict"])
print("Message:  ", plan_en["message"])
print("Cached:   ", plan_en["cached"])

print("\n=== 3. Verify audio_url downloads playable audio bytes ===")
audio_path = "/" + plan_ur["audio_url"].split("/", 3)[-1]
audio_resp = client.get(audio_path)
print(f"Audio GET status={audio_resp.status_code}, bytes={len(audio_resp.content)}")
