/**
 * Client for Abdullah's agents backend (FastAPI on Cloud Run).
 *   POST {NEXT_PUBLIC_API_URL}/plan  -> one verdict + bilingual message + audio + trace
 * When NEXT_PUBLIC_API_URL is not set, or the call fails, the app keeps
 * showing the Sahiwal sample so the demo never breaks.
 */
import type { AgentTraceStep, IrrigationRecommendation, Locale, VerdictAction } from "@/i18n";
import { to24h, type FarmProfile } from "./farmProfile";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export interface BackendTraceEntry {
  agent: string;
  summary: string;
  finding: string;
  ms: number;
}

export interface BackendPlan {
  farm_id: string;
  verdict: "skip" | "water tonight" | "wait for canal turn" | string;
  reason: string;
  reasons?: { ur: string; en: string };
  recommended_hours: number;
  messages: { ur: string; en: string };
  saving: {
    pump_type: string;
    hours_saved: number;
    hours_to_run: number;
    pkr: number;
    litres: number;
    kwh: number;
    water_litres: number;
    water_m3: number;
    estimated_run_cost_pkr: number;
  };
  next_turn: {
    day: string;
    start_time: string;
    duration_hours: number;
    duration_min: number;
    next_turn_at?: string;
  } | null;
  trace: BackendTraceEntry[];
  language: string;
  message: string;
  audio_url: string | null;
  audio_source: string;
  mock_ai: boolean;
  cached: boolean;
}

/** Backend verdict strings -> the four card styles the UI knows. */
export function mapVerdict(verdict: string): VerdictAction {
  const v = verdict.trim().toLowerCase();
  if (v === "skip") return "skip";
  if (v === "water tonight") return "run";
  if (v === "wait for canal turn") return "turn";
  return "alert";
}

const DISTRICT_COORDS: [RegExp, number, number][] = [
  [/ساہیوال|sahiwal/i, 30.6682, 73.1114],
  [/اوکاڑہ|okara/i, 30.8138, 73.4534],
  [/فیصل آباد|faisalabad/i, 31.4504, 73.135],
  [/ملتان|multan/i, 30.1575, 71.5249],
  [/بہاولپور|bahawalpur/i, 29.3956, 71.6836],
  [/لاہور|lahore/i, 31.5204, 74.3587],
];

/** District name (Urdu or English) -> coordinates; Sahiwal when unknown. */
export function districtCoords(district: string | null | undefined): { lat: number; lng: number } {
  const hit = district ? DISTRICT_COORDS.find(([re]) => re.test(district)) : undefined;
  return hit ? { lat: hit[1], lng: hit[2] } : { lat: 30.6682, lng: 73.1114 };
}

const DAY_NAMES: Record<string, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};

/** Turns the onboarding profile into the /plan request body. */
export function buildPlanRequest(farm: FarmProfile | null, locale: Locale): Record<string, unknown> {
  const body: Record<string, unknown> = { language: locale };
  if (!farm) return body;

  const coords = DISTRICT_COORDS.find(([re]) => re.test(farm.district));
  if (coords) {
    body.latitude = coords[1];
    body.longitude = coords[2];
  }
  body.farm_id = `farm-${farm.phone.replace(/\D/g, "")}`;
  body.crop = farm.crops[0] ?? "wheat";
  body.growth_stage = farm.sowing === "1w" || farm.sowing === "2w" ? "initial" : "vegetative";
  body.soil_type = farm.soil;
  body.pump_type = farm.pump === "none" ? "diesel" : farm.pump;
  body.turn_day = DAY_NAMES[farm.turn.day];
  body.turn_start_time = to24h(farm.turn);
  body.turn_duration_hours = farm.turn.durationMin / 60;
  return body;
}

export async function fetchPlan(body: Record<string, unknown>, signal?: AbortSignal): Promise<BackendPlan> {
  const res = await fetch(`${API_URL}/plan`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`/plan returned ${res.status}`);
  return (await res.json()) as BackendPlan;
}

const AGENT_INFO: Record<string, { ur: string; en: string; ur_summary: string }> = {
  schedule_weather_agent: {
    ur: "موسم اور واری",
    en: "Schedule & Weather",
    ur_summary: "اگلی نہری واری اور آنے والے 7 دن کا موسم دیکھا۔",
  },
  crop_water_need_agent: {
    ur: "فصل کی پیاس",
    en: "Crop Water-Need",
    ur_summary: "کھیت کے وتر اور فصل کی ضرورت کا حساب لگایا۔",
  },
  nehri_planner_agent: {
    ur: "ہم آہنگی (کوآرڈینیٹر)",
    en: "Coordinator",
    ur_summary: "دونوں ایجنٹوں کے نتائج ملا کر ایک فیصلہ کیا۔",
  },
  action_alert_agent: {
    ur: "فیصلہ اور اطلاع",
    en: "Action & Alert",
    ur_summary: "بچت کا حساب لگایا اور اردو آواز کا پیغام بنایا۔",
  },
};

/** Drops the first sentence when it just repeats the headline. */
function afterFirstSentence(text: string): string {
  const m = text.match(/^[^۔.]*[۔.]\s*([\s\S]+)$/);
  return m ? m[1].trim() : text;
}

function mapTrace(trace: BackendTraceEntry[]): AgentTraceStep[] {
  return trace.map((entry, i) => {
    const info = AGENT_INFO[entry.agent] ?? { ur: entry.agent, en: entry.agent, ur_summary: entry.summary };
    return {
      id: entry.agent,
      stepNumber: i + 1,
      title: { ur: info.ur, en: info.en },
      summary: { ur: info.ur_summary, en: entry.summary },
      metrics: [],
      status: "done",
      agent: entry.agent,
      ms: entry.ms,
      finding: entry.finding,
    };
  });
}

/** Keeps "ٹیوب ویل" and "4,500 روپے" on one line when Urdu text wraps. */
export function tidyUrdu(text: string): string {
  return text
    .replace(/ٹیوب ویل/g, "ٹیوب\u00a0ویل")
    .replace(/(\d) (?=[\u0600-\u06FF])/g, "$1\u00a0");
}

/** Backend plan -> the recommendation shape every screen already renders. */
export function mapPlan(plan: BackendPlan): IrrigationRecommendation {
  const why = plan.reasons?.ur?.trim() && plan.reasons?.en?.trim() ? plan.reasons : null;
  return {
    action: mapVerdict(plan.verdict),
    hours: plan.recommended_hours,
    saving: { pkr: plan.saving.pkr, litres: plan.saving.litres },
    reason: {
      ur: tidyUrdu(afterFirstSentence(plan.messages.ur)),
      en: afterFirstSentence(plan.messages.en),
    },
    why: why ? { ur: tidyUrdu(why.ur), en: why.en } : undefined,
    audioUrl: plan.audio_url,
    trace: mapTrace(plan.trace),
  };
}
