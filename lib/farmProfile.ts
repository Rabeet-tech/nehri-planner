/**
 * The farm a farmer sets up in onboarding. Saved per device; this is the
 * same shape the backend's /plan request needs (crop, pump, turn, location).
 */
export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type Period = "night" | "morning" | "evening";
export type CropKey = "wheat" | "rice" | "sugarcane" | "cotton";
export type SoilKey = "sandy" | "loam" | "clay";
export type PumpKey = "diesel" | "electric" | "solar" | "none";

export interface CanalTurn {
  day: DayKey;
  hour: number; // 1..12
  minute: number; // 0..59
  period: Period;
  durationMin: number;
}

export interface FarmProfile {
  name: string;
  district: string;
  crops: CropKey[];
  sowing: "1w" | "2w" | "1m" | "2m";
  acres: number;
  soil: SoilKey;
  turn: CanalTurn;
  pump: PumpKey;
  water: "sweet" | "salty";
  phone: string;
  createdAt: string;
}

export const DAYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const KEY = "nehri.farm.v1";
const EVENT = "nehri-farm-change";

export function saveFarmProfile(profile: FarmProfile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearFarmProfile() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeFarm(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function getFarmSnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export const getFarmServerSnapshot = () => "";

export function parseFarm(raw: string): FarmProfile | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as FarmProfile;
  } catch {
    return null;
  }
}

/** "2:30" in 24h for the backend (night 2:30 -> 02:30, evening 7 -> 19:00). */
export function to24h(turn: CanalTurn): string {
  let h = turn.hour % 12;
  if (turn.period === "evening") h += 12;
  if (turn.period === "night" && turn.hour >= 7 && turn.hour <= 11) h += 12;
  return `${String(h).padStart(2, "0")}:${String(turn.minute).padStart(2, "0")}`;
}

const DAY_INDEX: Record<DayKey, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/**
 * Hours from `now` until the next turn. "Tuesday night 2:30" is how farmers
 * say the small hours *after* Monday's day ends — the night belongs to the
 * named day, so it starts at 02:30 on Tuesday's calendar date... unless the
 * hour is late evening (7–11), which is still that same day.
 */
export function hoursUntilTurn(turn: CanalTurn, now = new Date()): number {
  const [hh, mm] = to24h(turn).split(":").map(Number);
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  const diffDays = (DAY_INDEX[turn.day] - now.getDay() + 7) % 7;
  target.setDate(target.getDate() + diffDays);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 7);
  return Math.round((target.getTime() - now.getTime()) / 3_600_000);
}

/* ---------- First-run: farm, or an explicit choice to look at the sample ---------- */

const DEMO_KEY = "nehri.demo.v1";

/** The visitor chose "see a sample farm" on the welcome screen. */
export function setDemoMode(on: boolean) {
  try {
    if (on) window.localStorage.setItem(DEMO_KEY, "1");
    else window.localStorage.removeItem(DEMO_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function getDemoSnapshot(): string {
  try {
    return window.localStorage.getItem(DEMO_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Forget everything on this phone: farm, sample choice, savings, cached plan. */
export function clearEverything() {
  try {
    for (const key of [KEY, DEMO_KEY, "nehri.ledger.v1", "nehri.lastPlan.v1", "nehri.lastPlan.v2", "nehri.forecast.v1"]) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
  window.dispatchEvent(new Event("nehri-ledger-change"));
}
