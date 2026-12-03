/**
 * Builds the Pani Khata tanks for the farmer's OWN crops.
 * The moisture level is an estimate, and is labelled as one: it starts from the
 * agents' verdict for the main crop, then shifts each crop by how thirsty it is
 * (FAO-56 crop coefficient for its growth stage), the soil's water-holding
 * capacity, and the real evaporation (ET0) in the 7-day forecast.
 */
import type { CropTankData, VerdictAction } from "@/i18n";
import type { CropKey, FarmProfile, SoilKey } from "./farmProfile";

type Growth = NonNullable<CropTankData["growth"]>;

const GROWTH: Record<FarmProfile["sowing"], Growth> = { "1w": "early", "2w": "early", "1m": "growing", "2m": "full" };

/** FAO-56 style crop coefficients by growth stage. */
const KC: Record<CropKey, Record<Growth, number>> = {
  wheat: { early: 0.4, growing: 0.75, full: 1.1 },
  rice: { early: 1.05, growing: 1.1, full: 1.2 },
  sugarcane: { early: 0.45, growing: 0.8, full: 1.2 },
  cotton: { early: 0.4, growing: 0.75, full: 1.1 },
};

/** Water the root zone can hold, mm (field capacity minus wilting point). */
const CAPACITY: Record<SoilKey, number> = { sandy: 70, loam: 110, clay: 140 };

const BASE_BY_VERDICT: Record<VerdictAction, number> = { skip: 68, turn: 60, run: 38, alert: 30 };
const STRESS = 35;

export function buildTanks(
  farm: FarmProfile,
  action: VerdictAction | null,
  et0Mm: number[],
  rainMm: number[],
): CropTankData[] {
  const growth = GROWTH[farm.sowing] ?? "growing";
  const crops = farm.crops.length ? farm.crops : (["wheat"] as CropKey[]);
  const main = crops[0];
  const capacity = CAPACITY[farm.soil] ?? 110;
  const base = action ? BASE_BY_VERDICT[action] : 58;
  const avgEt0 = et0Mm.length ? et0Mm.reduce((a, b) => a + b, 0) / et0Mm.length : 3;
  const weekRain = rainMm.reduce((a, b) => a + b, 0);
  const weekEt0 = et0Mm.reduce((a, b) => a + b, 0) || avgEt0 * 7;
  const acresEach = Math.max(0.5, Math.round((farm.acres / crops.length) * 2) / 2);

  return crops.map((crop) => {
    const kc = KC[crop][growth];
    const pct = Math.round(Math.min(90, Math.max(25, base - (kc - KC[main][growth]) * 25)));
    const dailyUsePct = ((avgEt0 * kc) / capacity) * 100;
    const days = Math.max(0, Math.min(14, Math.floor((pct - STRESS) / Math.max(dailyUsePct, 0.5))));
    return {
      id: crop,
      growth,
      estimate: true,
      acres: acresEach,
      moisturePercent: pct,
      stressThresholdPercent: STRESS,
      daysRemaining: days,
      variant: pct < 45 ? "run" : "water",
      capacityMm: capacity,
      balance: {
        canal: 0,
        rain: Math.round(weekRain),
        tubewell: 0,
        et: -Math.round(weekEt0 * kc),
      },
    };
  });
}
