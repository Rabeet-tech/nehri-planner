"use client";

import { SAHIWAL_DEMO_STATE, type CropTankData } from "@/i18n";
import { usePlan } from "@/components/PlanProvider";
import { buildTanks } from "./fieldTanks";
import type { DayKey, FarmProfile } from "./farmProfile";
import { useForecast, type Forecast } from "./useForecast";
import { useFarm, useVisitor, type Visitor } from "./useFarm";

const EN_DAY: Record<string, DayKey> = {
  monday: "mon", tuesday: "tue", wednesday: "wed", thursday: "thu", friday: "fri", saturday: "sat", sunday: "sun",
};

export interface FarmView {
  visitor: Visitor;
  farm: FarmProfile | null;
  /** True while showing the sample Sahiwal farm (the visitor chose it). */
  isSample: boolean;
  turnDay: DayKey;
  forecast: Forecast;
  tanks: CropTankData[];
}

/** One place that decides what the dashboard shows: the farmer's own farm, or the sample. */
export function useFarmView(): FarmView {
  const visitor = useVisitor();
  const farm = useFarm();
  const plan = usePlan();
  const liveDay = plan.raw?.next_turn?.day ? EN_DAY[plan.raw.next_turn.day.toLowerCase()] : undefined;
  const turnDay: DayKey = farm?.turn.day ?? liveDay ?? "tue";
  const forecast = useForecast(farm?.district ?? null, turnDay);
  const hasAdvice = plan.status === "live" || plan.status === "offline";

  const tanks = farm
    ? buildTanks(farm, hasAdvice ? plan.recommendation.action : null, forecast.et0Mm, forecast.rainMm)
    : SAHIWAL_DEMO_STATE.tanks;

  return { visitor, farm, isSample: !farm, turnDay, forecast, tanks };
}
