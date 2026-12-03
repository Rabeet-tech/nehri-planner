"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getDemoSnapshot,
  getFarmServerSnapshot,
  getFarmSnapshot,
  parseFarm,
  subscribeFarm,
  type FarmProfile,
} from "./farmProfile";

/** The farm saved in onboarding, or null while the app shows the sample farm. */
export function useFarm(): FarmProfile | null {
  const raw = useSyncExternalStore(subscribeFarm, getFarmSnapshot, getFarmServerSnapshot);
  return useMemo(() => parseFarm(raw), [raw]);
}

export type Visitor = "unknown" | "new" | "demo" | "farmer";

const SERVER = "__server__";

/**
 * Who is looking at the app on this phone:
 * - "unknown": not hydrated yet (render nothing farm-specific)
 * - "new": no farm, hasn't chosen the sample -> send to /welcome
 * - "demo": chose to look at the sample farm
 * - "farmer": has set up their own farm
 */
export function useVisitor(): Visitor {
  const farmRaw = useSyncExternalStore(subscribeFarm, getFarmSnapshot, () => SERVER);
  const demoRaw = useSyncExternalStore(subscribeFarm, getDemoSnapshot, () => SERVER);
  if (farmRaw === SERVER || demoRaw === SERVER) return "unknown";
  if (parseFarm(farmRaw)) return "farmer";
  if (demoRaw) return "demo";
  return "new";
}
