"use client";

import { useEffect, useState } from "react";
import { SAHIWAL_DEMO_STATE, type WeatherDay } from "@/i18n";
import { districtCoords } from "./api";
import type { DayKey } from "./farmProfile";

/**
 * Real 7-day weather for the farm's district, straight from Open-Meteo
 * (free, no key, works from the browser). Cached on the phone for 3 hours.
 * Falls back to the sample week if the network is down.
 */
export interface Forecast {
  status: "loading" | "live" | "sample";
  days: WeatherDay[];
  /** Rain (mm) and reference crop water use ET0 (mm) per day, today first. */
  rainMm: number[];
  et0Mm: number[];
}

const CACHE_KEY = "nehri.forecast.v1";
const TTL_MS = 3 * 60 * 60 * 1000;
const WEEKDAYS: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

interface OpenMeteoDaily {
  time: string[];
  rain_sum: (number | null)[];
  precipitation_probability_max: (number | null)[];
  temperature_2m_max: (number | null)[];
  cloud_cover_mean?: (number | null)[];
  et0_fao_evapotranspiration?: (number | null)[];
}

function toDays(daily: OpenMeteoDaily, turnDay: DayKey): Forecast {
  const days: WeatherDay[] = daily.time.slice(0, 7).map((date, i) => {
    const weekday = WEEKDAYS[new Date(`${date}T12:00:00`).getDay()];
    const rain = Math.round(daily.rain_sum[i] ?? 0);
    const prob = daily.precipitation_probability_max[i] ?? 0;
    const cloud = daily.cloud_cover_mean?.[i] ?? 0;
    const condition: WeatherDay["condition"] =
      rain >= 2 ? "rain" : rain > 0 || prob >= 50 || cloud >= 60 ? "cloud" : "sun";
    return {
      key: (i === 0 ? "today" : weekday) as WeatherDay["key"],
      condition,
      tempC: Math.round(daily.temperature_2m_max[i] ?? 0),
      rainMm: rain > 0 ? rain : undefined,
      isCanalTurn: weekday === turnDay,
    };
  });
  return {
    status: "live",
    days,
    rainMm: daily.time.slice(0, 7).map((_, i) => daily.rain_sum[i] ?? 0),
    et0Mm: daily.time.slice(0, 7).map((_, i) => daily.et0_fao_evapotranspiration?.[i] ?? 3),
  };
}

function sample(turnDay: DayKey): Forecast {
  const days = SAHIWAL_DEMO_STATE.weatherStrip.map((d) => ({
    ...d,
    isCanalTurn: d.key === turnDay,
    condition: d.condition === "turn" ? ("sun" as const) : d.condition,
  }));
  return {
    status: "sample",
    days,
    rainMm: days.map((d) => d.rainMm ?? 0),
    et0Mm: days.map(() => 3),
  };
}

function readCache(key: string): OpenMeteoDaily | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { key: string; at: number; daily: OpenMeteoDaily };
    return saved.key === key && Date.now() - saved.at < TTL_MS ? saved.daily : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, daily: OpenMeteoDaily) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ key, at: Date.now(), daily }));
  } catch {
    /* storage full or blocked */
  }
}

export function useForecast(district: string | null | undefined, turnDay: DayKey): Forecast {
  const { lat, lng } = districtCoords(district);
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const [daily, setDaily] = useState<OpenMeteoDaily | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const cached = readCache(cacheKey);
    if (cached) {
      const id = window.requestAnimationFrame(() => {
        if (!cancelled) setDaily(cached);
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(id);
      };
    }
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      "&daily=rain_sum,precipitation_probability_max,temperature_2m_max,cloud_cover_mean,et0_fao_evapotranspiration" +
      "&timezone=Asia%2FKarachi&forecast_days=7";
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: { daily?: OpenMeteoDaily }) => {
        if (cancelled || !json.daily?.time?.length) throw new Error("empty");
        writeCache(cacheKey, json.daily);
        setDaily(json.daily);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [cacheKey, lat, lng]);

  if (daily) return toDays(daily, turnDay);
  const fallback = sample(turnDay);
  return failed ? fallback : { ...fallback, status: "loading" };
}
