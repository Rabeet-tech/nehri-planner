import ur from "./ur.json";
import en from "./en.json";

export type Locale = "ur" | "en";
export type Dictionary = typeof ur;

export const dictionaries: Record<Locale, Dictionary> = {
  ur,
  en,
};

/** A district saved in one language, shown in the current one ("اوکاڑہ" -> "Okara"). */
export function localizeDistrict(name: string, locale: Locale): string {
  for (const d of Object.values(dictionaries)) {
    const i = d.onboarding.districts.indexOf(name);
    if (i >= 0) return dictionaries[locale].onboarding.districts[i] ?? name;
  }
  return name;
}

export type VerdictAction = "skip" | "run" | "turn" | "alert";

export interface AgentTraceStep {
  id: string;
  stepNumber: number;
  title: {
    ur: string;
    en: string;
  };
  summary: {
    ur: string;
    en: string;
  };
  metrics: {
    label: { ur: string; en: string };
    /** Plain string for language-neutral values ("64%"), or per-language text. */
    value: string | { ur: string; en: string };
  }[];
  status: "done";
  /** Backend agent name, e.g. "schedule_weather_agent" */
  agent?: string;
  /** How long this agent took, in milliseconds */
  ms?: number;
  /** The agent's raw finding from the backend (English, technical). */
  finding?: string;
}

export interface IrrigationRecommendation {
  action: VerdictAction;
  hours: number;
  saving: {
    pkr: number;
    litres: number;
  };
  reason: {
    ur: string;
    en: string;
  };
  /** The agents' "why" (e.g. "About 17.6 mm of rain is expected…"); shown under the headline. */
  why?: {
    ur: string;
    en: string;
  };
  audioUrl: string | null;
  trace: AgentTraceStep[];
}

export interface WeatherDay {
  key: keyof Dictionary["weather"]["days"];
  tempC: number;
  rainMm?: number;
  condition: "sun" | "cloud" | "rain" | "turn";
  isCanalTurn?: boolean;
}

export interface CropTankData {
  id: "wheat" | "rice" | "sugarcane" | "cotton";
  /** Growth stage words key (from the farmer's sowing date); sample farm uses its own. */
  growth?: "early" | "growing" | "full";
  /** True when the moisture is an estimate (shown with an "estimate" label). */
  estimate?: boolean;
  acres: number;
  moisturePercent: number;
  stressThresholdPercent: number;
  daysRemaining: number;
  variant: "water" | "run";
  /** Root-zone water the soil can hold, in mm (top of the tank). */
  capacityMm: number;
  /** This week's water balance in mm: what filled and drained the tank. */
  balance: { canal: number; rain: number; tubewell: number; et: number };
}

export interface FarmDemoState {
  farmer: {
    totalAcres: number;
    canalTurnTime: string;
    canalTurnDurationMin: number;
    hoursUntilTurn: number;
  };
  recommendation: IrrigationRecommendation;
  weatherStrip: WeatherDay[];
  tanks: CropTankData[];
}

export const SAHIWAL_DEMO_STATE: FarmDemoState = {
  farmer: {
    totalAcres: 12,
    canalTurnTime: "2:30",
    canalTurnDurationMin: 90,
    hoursUntilTurn: 30,
  },
  recommendation: {
    action: "skip",
    hours: 0,
    saving: {
      pkr: 4500,
      litres: 15,
    },
    reason: {
      ur: "جمعرات کو 18 mm بارش متوقع ہے اور منگل رات 2:30 بجے نہری واری آ رہی ہے۔ کھیت میں ابھی وتر موجود ہے۔",
      en: "18 mm rain is forecast Thursday, and your canal turn arrives Tuesday night at 2:30 AM. Your soil still holds moisture.",
    },
    audioUrl: null,
    trace: [
      {
        id: "schedule-weather",
        agent: "schedule_weather_agent",
        ms: 640,
        stepNumber: 1,
        title: {
          ur: "1. موسم اور واری",
          en: "1. Schedule & Weather",
        },
        summary: {
          ur: "منگل رات 2:30 بجے 90 منٹ کی نہری واری اور جمعرات کو 18 mm بارش متوقع ہے۔",
          en: "90-minute canal turn Tuesday 2:30 AM, plus 18 mm rainfall forecast Thursday.",
        },
        metrics: [
          { label: { ur: "نہری واری", en: "Canal turn" }, value: { ur: "منگل رات 2:30", en: "Tue 2:30 AM" } },
          { label: { ur: "جمعرات بارش", en: "Thu rain" }, value: "18 mm" },
        ],
        status: "done",
      },
      {
        id: "crop-water-need",
        agent: "crop_water_need_agent",
        ms: 410,
        stepNumber: 2,
        title: {
          ur: "2. فصل کی پیاس",
          en: "2. Crop Water-Need",
        },
        summary: {
          ur: "گندم میں 64% (5 دن کا وتر) اور گنے میں 38% (کم پانی کی حد 35% سے اوپر) نمی موجود ہے۔",
          en: "Wheat holds 64% moisture (5 days) and Sugarcane holds 38% (above 35% stress line).",
        },
        metrics: [
          { label: { ur: "گندم", en: "Wheat" }, value: "64%" },
          { label: { ur: "گنا", en: "Sugarcane" }, value: "38%" },
        ],
        status: "done",
      },
      {
        id: "action-alert",
        agent: "action_alert_agent",
        ms: 1180,
        stepNumber: 3,
        title: {
          ur: "3. فیصلہ اور اطلاع",
          en: "3. Action & Alert",
        },
        summary: {
          ur: "آج رات ڈیزل ٹیوب ویل بند رکھنے سے 4,500 روپے اور 15 لیٹر ڈیزل کی بچت ہوگی۔",
          en: "Skipping tonight's diesel tubewell saves Rs 4,500 and 15 L of diesel.",
        },
        metrics: [
          { label: { ur: "بچت", en: "Saving" }, value: { ur: "4,500 روپے", en: "Rs 4,500" } },
          { label: { ur: "ڈیزل", en: "Diesel" }, value: { ur: "15 لیٹر", en: "15 L" } },
        ],
        status: "done",
      },
    ],
  },
  weatherStrip: [
    { key: "today", tempC: 24, condition: "sun" },
    { key: "tue", tempC: 23, condition: "turn", isCanalTurn: true },
    { key: "wed", tempC: 22, condition: "cloud" },
    { key: "thu", tempC: 19, rainMm: 18, condition: "rain" },
    { key: "fri", tempC: 20, rainMm: 4, condition: "rain" },
    { key: "sat", tempC: 21, condition: "sun" },
    { key: "sun", tempC: 22, condition: "sun" },
  ],
  tanks: [
    {
      id: "wheat",
      acres: 7,
      moisturePercent: 64,
      stressThresholdPercent: 35,
      daysRemaining: 5,
      variant: "water",
      capacityMm: 100,
      balance: { canal: 42, rain: 8, tubewell: 0, et: -18 },
    },
    {
      id: "sugarcane",
      acres: 5,
      moisturePercent: 46,
      stressThresholdPercent: 35,
      daysRemaining: 5,
      variant: "run",
      capacityMm: 120,
      balance: { canal: 30, rain: 8, tubewell: 0, et: -26 },
    },
  ],
};
