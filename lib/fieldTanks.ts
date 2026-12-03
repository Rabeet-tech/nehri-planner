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

/** Days since sowing for each answer in setup. */
const DAYS_SINCE: Record<FarmProfile["sowing"], number> = { "1w": 7, "2w": 14, "1m": 30, "2m": 60 };

/**
 * FAO-56 crop coefficients (Table 12) and stage lengths in days (Table 11),
 * the same numbers as backend/fao56/crop_data.py.
 */
const FAO56: Record<CropKey, { ini: number; mid: number; end: number; days: [number, number, number, number] }> = {
  wheat: { ini: 0.3, mid: 1.15, end: 0.25, days: [20, 25, 60, 30] },
  rice: { ini: 1.05, mid: 1.2, end: 0.75, days: [30, 30, 60, 30] },
  sugarcane: { ini: 0.4, mid: 1.25, end: 0.75, days: [35, 60, 190, 120] },
  cotton: { ini: 0.35, mid: 1.15, end: 0.7, days: [30, 50, 60, 55] },
};

/** Kc on a given day after sowing: flat, rising, flat, falling (FAO-56 Fig. 25). */
export function kcOnDay(crop: CropKey, day: number): number {
  const c = FAO56[crop];
  const [ini, dev, mid, late] = c.days;
  let n = Math.max(0, day);
  if (n < ini) return c.ini;
  n -= ini;
  if (n < dev) return c.ini + ((c.mid - c.ini) * n) / dev;
  n -= dev;
  if (n < mid) return c.mid;
  n -= mid;
  if (n < late) return c.mid + ((c.end - c.mid) * n) / late;
  return c.end;
}

/** Stage words for the card: initial -> early, development -> growing, mid/late -> full. */
function growthOn(crop: CropKey, day: number): Growth {
  const [ini, dev] = FAO56[crop].days;
  return day < ini ? "early" : day < ini + dev ? "growing" : "full";
}

/** The forecast covers a week, so we never promise more than two. */
export const MAX_DAYS = 14;

/** "5", or "14+" for an estimate that hit the cap (it may well last longer). */
export function daysText(tank: Pick<CropTankData, "daysRemaining" | "estimate">): string {
  return tank.estimate && tank.daysRemaining >= MAX_DAYS ? `${MAX_DAYS}+` : String(tank.daysRemaining);
}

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
  const crops = farm.crops.length ? farm.crops : (["wheat"] as CropKey[]);
  const main = crops[0];
  const capacity = CAPACITY[farm.soil] ?? 110;
  const base = action ? BASE_BY_VERDICT[action] : 58;
  const avgEt0 = et0Mm.length ? et0Mm.reduce((a, b) => a + b, 0) / et0Mm.length : 3;
  const weekRain = rainMm.reduce((a, b) => a + b, 0);
  const weekEt0 = et0Mm.reduce((a, b) => a + b, 0) || avgEt0 * 7;
  const acresEach = Math.max(0.5, Math.round((farm.acres / crops.length) * 2) / 2);

  return crops.map((crop) => {
    const day = DAYS_SINCE[farm.sowing] ?? 30;
    const kc = kcOnDay(crop, day);
    // A thirstier crop than the main one has drawn the soil down further.
    const pct = Math.round(Math.min(90, Math.max(25, base - (kc - kcOnDay(main, day)) * 25)));
    const dailyUsePct = ((avgEt0 * kc) / capacity) * 100;
    const days = Math.max(0, Math.min(MAX_DAYS, Math.floor((pct - STRESS) / Math.max(dailyUsePct, 0.5))));
    return {
      id: crop,
      growth: growthOn(crop, day),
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
