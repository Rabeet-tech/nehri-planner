"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getFarmServerSnapshot, getFarmSnapshot, parseFarm, subscribeFarm, type FarmProfile } from "./farmProfile";

/** The farm saved in onboarding, or null while the app shows the sample farm. */
export function useFarm(): FarmProfile | null {
  const raw = useSyncExternalStore(subscribeFarm, getFarmSnapshot, getFarmServerSnapshot);
  return useMemo(() => parseFarm(raw), [raw]);
}
