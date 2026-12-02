"""Quick local test for Part 6 (Coordinator root agent running Agent 1 -> Agent 2)."""

import os

# Keep GEMINI_ENABLED=false for offline/credit-free local testing while billing is in backlog.
# Set GEMINI_ENABLED=true once your hackathon billing account is active to run live Vertex AI!
os.environ.setdefault("GEMINI_ENABLED", "false")

from nehri_agent.agent import run_coordinator_sync

print("=== Test 1: Dry flowering wheat -> 'water tonight' ===")
res1 = run_coordinator_sync(
    farm_id="demo-sahiwal",
    crop="wheat",
    growth_stage="flowering",
    soil_water_mm=26.0,
    soil_type="loam",
)
print(f"Verdict: {res1['verdict']}")
print(f"Reason:  {res1['reason']}")
print(f"Traces:  {[t['agent'] for t in res1['trace']]}")

print("\n=== Test 2: Rainy forecast -> 'skip' ===")
rainy_days = [
    {"date": "2026-12-03", "rainMm": 0.0, "rainProb": 10, "tMax": 22.0, "et0Mm": 2.0},
    {"date": "2026-12-04", "rainMm": 25.0, "rainProb": 85, "tMax": 19.5, "et0Mm": 1.4},
    {"date": "2026-12-05", "rainMm": 6.0, "rainProb": 60, "tMax": 20.5, "et0Mm": 1.6},
]
res2 = run_coordinator_sync(
    farm_id="demo-sahiwal",
    crop="sugarcane",
    growth_stage="vegetative",
    soil_water_mm=38.0,
    soil_type="clay",
    forecast_override=rainy_days,
)
print(f"Verdict: {res2['verdict']}")
print(f"Reason:  {res2['reason']}")

print("\n=== Test 3: Moist wheat before canal turn -> 'wait for canal turn' ===")
res3 = run_coordinator_sync(
    farm_id="demo-sahiwal",
    crop="wheat",
    growth_stage="vegetative",
    soil_water_mm=45.0,
    soil_type="loam",
)
print(f"Verdict: {res3['verdict']}")
print(f"Reason:  {res3['reason']}")
