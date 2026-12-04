# Nehri Planner — Backend (FastAPI + Google ADK)

## Live Cloud Run URLs (`nehri-planner` · `us-central1`)
- **Backend API:** https://nehri-planner-backend-998972018324.us-central1.run.app
  - Health check: https://nehri-planner-backend-998972018324.us-central1.run.app/health
  - Swagger docs: https://nehri-planner-backend-998972018324.us-central1.run.app/docs
- **Frontend App:** https://nehri-planner-frontend-998972018324.us-central1.run.app

## What Is Built
- **Orchestrator + 3 Google ADK Specialist Agents:**
  1. `schedule_weather_agent` — Weekly canal turns (warabandi) + 7-day Open-Meteo forecast (3h cache + offline fallback so `/plan` never fails with 500).
  2. `crop_water_need_agent` — Soil water balance + critical growth-stage protection.
  3. `action_alert_agent` — Pump-aware savings (`Rs 4,500 / 15 L` diesel, electric kWh, solar groundwater litres), natural farmer-Urdu + English alerts, and real speech via **Gemini TTS (`gemini-3.8-flash-tts`, `Cruz`)** on Vertex AI (with Google Cloud TTS MP3 fallback).
- **Endpoints:**
  - `GET /health` -> `{"status": "ok"}`
  - `POST /plan` & `POST /plan/{farm_id}` -> Bilingual verdict, message, reason, saving, real agent traces, and cached HTTPS `audio_url`.
  - `GET /audio/{filename}` -> Serves cached voice notes.
  - `POST /speak` `{"text", "language"}` -> `{"audio_url"}`: reads any short app text (max 600 chars) with the same Google voice; the app uses it when the device has no Urdu voice (Windows).
- **Zero-cost local mode:** `USE_MOCK_AI=TRUE` by default locally; `USE_MOCK_AI=FALSE` on Cloud Run.

## Redeploy Command (Windows PowerShell)
```powershell
cd backend
gcloud run deploy nehri-planner-backend --source . --project=nehri-planner --region=us-central1 --allow-unauthenticated --min-instances=0 --memory=512Mi --set-env-vars="GOOGLE_GENAI_USE_VERTEXAI=TRUE,GOOGLE_CLOUD_LOCATION=global,GOOGLE_CLOUD_PROJECT=nehri-planner,GEMINI_MODEL=gemini-3.8-flash,GEMINI_FLASH_LITE_MODEL=gemini-3.5-flash-lite,GEMINI_TTS_LOCATION=global,GEMINI_TTS_MODEL=gemini-3.8-flash-tts,GEMINI_TTS_VOICE=Cruz,USE_MOCK_AI=FALSE,GEMINI_ENABLED=true"
```

## Left for Day 3
- Record the ~3 minute demo video and submit!
