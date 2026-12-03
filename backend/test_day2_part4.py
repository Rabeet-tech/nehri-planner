"""Day 2 Part 4 test: full Urdu (default, RTL) and English (LTR) parity for alerts, reasons, and errors."""

import os
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

os.environ.setdefault("USE_MOCK_AI", "TRUE")

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

print("=== 1. POST /plan (default language -> Urdu RTL) ===")
r_ur = client.post(
    "/plan",
    json={
        "farm_id": "demo-sahiwal",
        "crop": "wheat",
        "growth_stage": "flowering",
        "soil_water_mm": 26.0,
        "pump_type": "diesel",
    },
)
d_ur = r_ur.json()
assert r_ur.status_code == 200
assert d_ur["language"] == "ur" and d_ur["dir"] == "rtl"
print(f"Language: {d_ur['language']} ({d_ur['dir']})")
print(f"Verdict:  {d_ur['verdict']}")
print(f"Reason:   {d_ur['reason']}")
print(f"Alert:    {d_ur['message']}")

print("\n=== 2. POST /plan (English -> LTR) ===")
r_en = client.post(
    "/plan",
    json={
        "farm_id": "demo-sahiwal",
        "crop": "wheat",
        "growth_stage": "flowering",
        "soil_water_mm": 26.0,
        "pump_type": "diesel",
        "language": "en",
    },
)
d_en = r_en.json()
assert r_en.status_code == 200
assert d_en["language"] == "en" and d_en["dir"] == "ltr"
print(f"Language: {d_en['language']} ({d_en['dir']})")
print(f"Verdict:  {d_en['verdict']}")
print(f"Reason:   {d_en['reason']}")
print(f"Alert:    {d_en['message']}")

print("\n=== 3. Bilingual Validation Error (Urdu default vs English) ===")
err_ur = client.post("/plan", json={"soil_water_mm": -5}).json()
err_en = client.post("/plan", json={"soil_water_mm": -5, "language": "en"}).json()
assert err_ur["language"] == "ur" and err_ur["dir"] == "rtl"
assert err_en["language"] == "en" and err_en["dir"] == "ltr"
print(f"Error (ur/{err_ur['dir']}): {err_ur['error']}")
print(f"Error (en/{err_en['dir']}): {err_en['error']}")

print("\n=== 4. Bilingual 404 Audio Error (?lang=ur vs ?lang=en) ===")
a_ur = client.get("/audio/missing.mp3").json()
a_en = client.get("/audio/missing.mp3?lang=en").json()
print(f"Audio 404 (ur/{a_ur['dir']}): {a_ur['error']}")
print(f"Audio 404 (en/{a_en['dir']}): {a_en['error']}")
print("\nALL DAY 2 PART 4 CHECKS PASSED!")
