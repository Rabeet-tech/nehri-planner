/**
 * Pump economics — mirrors backend/nehri_agent/action_alert.py
 * (calculate_pump_saving) so the frontend never disagrees with the agent.
 * A skipped 3-hour diesel run = 15 L × Rs 300 = Rs 4,500.
 */
export type PumpType = "diesel" | "electric" | "solar";

export const PUMP = {
  litresPerHour: 5,
  dieselPkrPerLitre: 300,
  kwhPerHour: 15,
  gridPkrPerKwh: 55,
  waterLitresPerHour: 50_000,
  typicalRunHours: 3,
} as const;

export interface PumpTotals {
  pkr: number;
  dieselLitres: number;
  kwh: number;
  waterLitres: number;
  hours: number;
}

export function totalsForHours(hours: number, pump: PumpType): PumpTotals {
  const dieselLitres = pump === "diesel" ? hours * PUMP.litresPerHour : 0;
  const kwh = pump === "electric" ? hours * PUMP.kwhPerHour : 0;
  const pkr =
    pump === "diesel"
      ? Math.round(dieselLitres * PUMP.dieselPkrPerLitre)
      : pump === "electric"
        ? Math.round(kwh * PUMP.gridPkrPerKwh)
        : 0;
  return { pkr, dieselLitres, kwh, waterLitres: hours * PUMP.waterLitresPerHour, hours };
}

/** 1,200,000 -> 12 (lakh). Pakistani farmers count big volumes in lakh. */
export function toLakh(n: number): string {
  const lakh = n / 100_000;
  return Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1);
}

export function toMillion(n: number): string {
  return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2).replace(/\.?0+$/, "");
}
