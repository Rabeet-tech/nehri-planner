# نہری پلانر · Nehri Planner

Urdu-first, bilingual web app that tells a Punjab farmer whether to run the
diesel, electric or solar tubewell before the next canal turn (واری), sends
the advice as an Urdu voice note, and keeps a savings ledger.

Built for GDG Buildathon '26 by Abdullah (agents, backend, Cloud), Rabeet
(UI/UX, frontend) and Eshal (data, voice, story).

```
nehri-planner/
├── app/, components/, lib/, i18n/, styles/   ← Next.js frontend (this README)
└── backend/                                    ← FastAPI + ADK agents (Cloud Run)
```

---

## How the agents work

- **Live frontend:** https://nehri-planner-frontend-998972018324.us-central1.run.app
- **Live backend API:** https://nehri-planner-backend-998972018324.us-central1.run.app (`/health`, `/docs`)

Built with **Google ADK**, the **Nehri coordinator** (`nehri_planner_agent`) works with **3 sub-agents** to produce one clear decision for each farm:

1. **Schedule & Weather** (`schedule_weather_agent`) — checks the farmer's weekly canal turn (*warabandi*) alongside a 7-day **Open-Meteo** weather forecast (rainfall and evapotranspiration, with caching and offline fallback).
2. **Crop Water-Need** (`crop_water_need_agent`) — evaluates soil water balance and protects critical crop growth stages to recommend *skip*, *water tonight*, or *wait for canal turn*.
3. **Action & Alert** (`action_alert_agent`) — calculates pump-specific savings (diesel, grid electric, or solar) and prepares the bilingual Urdu/English alert and spoken voice note.

- **Models & voice:** **Gemini 3.8 Flash** and **Gemini 3.5 Flash-Lite** via **Vertex AI** power the coordinator and sub-agents; **Gemini TTS** generates the Urdu/English voice notes with **Cloud Text-to-Speech** as backup.
- **What our Google Cloud credits paid for:** **Vertex AI** (Gemini models and Gemini TTS), **Cloud Run** (hosting both the frontend and backend services in `us-central1`), and **Cloud Text-to-Speech** (backup voice synthesis).
- **Next steps:** connect Eshal's tested FAO-56 model in `backend/fao56` to the Crop Water-Need agent, store farm profiles and savings in **Firestore**, add **phone sign-in**, and send **scheduled alerts** before each canal turn.

---

## Frontend

Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS v4 ·
Noto Nastaliq Urdu + Noto Sans · installable PWA.

### Run it

```bash
npm install
cp .env.example .env.local      # then set NEXT_PUBLIC_API_URL (live backend URL)
npm run dev                     # http://localhost:3000   (English: ?lang=en)
```

| `NEXT_PUBLIC_API_URL` | What you see |
|---|---|
| empty (default) | Built-in Sahiwal sample farm. Every screen works. |
| `http://localhost:8080` | Abdullah's backend running locally (`USE_MOCK_AI=TRUE` costs nothing) |
| Cloud Run URL | Live agents. If the call fails, the app falls back to the last plan, then to the sample, and says so. |

Before pushing: `npm run lint && npm run build`.

### Screens

| Route | Screen | What it shows |
|---|---|---|
| `/welcome` | خوش آمدید · Welcome | First screen for a new visitor: add my farm, or see the sample farm |
| `/` | آج · Today | Verdict card (listen / OK), next canal turn countdown, 7-day weather, Pani Khata tanks per field |
| `/alert` | رات کی اطلاع · Night alert | What opens from the notification 12 h before the turn: voice note, OK / I'll still run it, hold-to-reply |
| `/how-we-decided` | فیصلہ کیسے ہوا | The agent chain with real findings and timings, plus the raw `/plan` JSON |
| `/field?crop=wheat` | پانی کھاتہ · Field tank | One field's soil water as a tank, stress line, this week's balance |
| `/savings` | بچت · Savings | Season total that follows the pump (diesel / grid / solar) + WhatsApp share card |
| `/voice` | بولیں · Ask by voice | Hold to talk in Urdu, Roman Urdu or English; the right agent answers aloud |
| `/onboarding` | Setup | 7 steps; the canal turn is *said*, not typed; phone OTP last |

### How it's put together

- **Urdu is the default.** `<html lang="ur" dir="rtl">`; `?lang=en` flips the
  whole app. Every string lives in `i18n/ur.json` and `i18n/en.json`.
- **Word order belongs to the language**, not the component: templates like
  `"{pkr} روپے کی بچت"` / `"Saves Rs {pkr}"` are filled with `<Tpl>`, which
  wraps numbers in `<bdi>` so `4,500`, `2:30`, `18 mm` never jump sides.
- **One type scale** (`lib/type.ts`) — Nastaliq gets line-height 1.85–2.1 so
  it never clips. Logical Tailwind properties only (`ms-`, `pe-`, `start-`).
- **One plan for the whole app** (`components/PlanProvider.tsx`) →
  `POST /plan`, mapped by `lib/api.ts`:
  `"skip"` → skip, `"water tonight"` → run, `"wait for canal turn"` → turn.
- **Savings maths mirrors the backend** (`lib/pump.ts` ↔
  `calculate_pump_saving`): 3 h × 5 L/h × Rs 300 = Rs 4,500 / 15 L.
- **Voice**: `lib/useVoicePlayback.ts` plays the backend MP3, else speech
  synthesis, else a timed visual; only one voice plays at a time.
  `components/HoldToTalk.tsx` uses on-device speech recognition when the
  phone has it and a demo reply when it doesn't, so the demo never stalls.
- **Understanding farmers**: `lib/parseTurn.ts` reads
  "منگل کی رات ڈھائی بجے، ڈیڑھ گھنٹہ" / "mangal ki raat dhai bajay" /
  "Tuesday night 2:30, 90 minutes" (Urdu fractions ڈھائی، ڈیڑھ، ساڑھے، سوا،
  پونے). `lib/askIntent.ts` routes voice questions to the owning agent.
- **Your farm, not a sample**: once a farmer sets up, Today shows only their
  crops, real 7-day weather for their district (Open-Meteo, straight from the
  browser), and advice only when the agents answered. The sample Sahiwal farm
  appears only when someone picks "see a sample farm" on the welcome screen.
- **Voice never fakes Urdu**: the backend's MP3 plays when there is one;
  otherwise the phone's own Urdu voice; if the device has none, the button
  says so instead of reading Urdu with an English voice.
- **Saved on the phone**: farm profile, savings ledger and last plan in
  `localStorage` (every access wrapped; private mode just shows the sample).
  "Start over" on Today clears it.

### Demo path (≈ 2 minutes)

1. `/` → Today in Urdu → tap **سنیں** → tap **فیصلہ کیسے ہوا؟** → open the raw trace
2. Bell → `/alert` → **ٹھیک ہے** → **اپنی بچت دیکھیں** (total jumps by Rs 4,500)
3. Savings → switch the pump to **سولر** (groundwater in lakh litres) → **Share on WhatsApp**
4. Centre mic → hold → "theek hai, skip kar diya", then "zameen sukhi hai"
5. Banner **اپنا کھیت شامل کریں** → say the turn → OTP `123456`
6. Flip **EN** anywhere — the whole app is equally complete in English

### Still to wire (backend side)

- Real phone OTP: replace `verify()` in `app/onboarding/page.tsx` with
  Firebase Phone Auth (add a Firebase test number for the demo).
- Saving the farm and the ledger to Firestore instead of `localStorage`.
- `POST /respond/{decisionId}` for OK / override / voice replies.
