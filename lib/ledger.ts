/**
 * The farmer's savings ledger ("بچت کھاتہ").
 * Stored per-device in localStorage so the demo shows the season total
 * grow the moment the farmer taps OK on an alert. Every access is wrapped:
 * private mode / blocked storage simply behaves like an empty ledger.
 */
export interface LedgerEntry {
  id: string;
  date: string; // ISO
  decision: "followed" | "overridden";
  pkr: number;
  litres: number;
  hours: number;
}

const KEY = "nehri.ledger.v1";
const EVENT = "nehri-ledger-change";

export function readLedger(): LedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as LedgerEntry[]) : [];
  } catch {
    return [];
  }
}

function write(entries: LedgerEntry[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage unavailable: keep going without persistence */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Decisions are per night; a "night" runs noon to noon, so 11 pm and 1 am are the same night. */
function nightKey(iso: string): string {
  return new Date(new Date(iso).getTime() - 12 * 3_600_000).toDateString();
}

/**
 * Records tonight's decision. One decision per night: tapping OK on Today, then
 * again on the alert (or saying "okay, skip it") replaces it instead of counting twice.
 */
export function addLedgerEntry(entry: Omit<LedgerEntry, "id" | "date">): LedgerEntry {
  const full: LedgerEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
  };
  const tonight = nightKey(full.date);
  write([full, ...readLedger().filter((e) => nightKey(e.date) !== tonight)]);
  return full;
}

export function removeLedgerEntry(id: string) {
  write(readLedger().filter((e) => e.id !== id));
}

export function subscribeLedger(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Demo season so far (before this device's own taps): eight skipped
 * 3-hour runs since wheat sowing. Real deployments read this from Firestore.
 */
export const SEASON_SEED: LedgerEntry[] = [
  ["2026-11-29", "followed"],
  ["2026-11-25", "followed"],
  ["2026-11-22", "overridden"],
  ["2026-11-19", "followed"],
  ["2026-11-15", "followed"],
  ["2026-11-12", "followed"],
  ["2026-11-08", "followed"],
  ["2026-11-05", "followed"],
  ["2026-11-01", "followed"],
].map(([date, decision], i) => ({
  id: `seed-${i}`,
  date: `${date}T21:00:00.000Z`,
  decision: decision as LedgerEntry["decision"],
  pkr: decision === "followed" ? 4500 : 0,
  litres: decision === "followed" ? 15 : 0,
  hours: decision === "followed" ? 3 : 0,
}));

/** Stable string snapshot for useSyncExternalStore (parsing happens in the component). */
export function getLedgerSnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function getLedgerServerSnapshot(): string {
  return "[]";
}

export function parseLedger(raw: string): LedgerEntry[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LedgerEntry[]) : [];
  } catch {
    return [];
  }
}
