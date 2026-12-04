"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAHIWAL_DEMO_STATE, type IrrigationRecommendation } from "@/i18n";
import { API_URL, buildPlanRequest, fetchPlan, mapPlan, type BackendPlan } from "@/lib/api";
import { useFarm } from "@/lib/useFarm";
import { useI18n } from "./LanguageProvider";

export type PlanStatus = "sample" | "loading" | "live" | "offline" | "error";

interface PlanContextValue {
  status: PlanStatus;
  recommendation: IrrigationRecommendation;
  /** The raw backend response (for "How we decided" → raw trace). */
  raw: BackendPlan | null;
  /** How long the last /plan call took end to end. */
  elapsedMs: number | null;
  refresh: () => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);
const TIMEOUT_MS = 25_000;
const CACHE_KEY = "nehri.lastPlan.v2";

/** A plan this fresh is shown at once (as live) while a new one loads. */
const FRESH_MS = 6 * 60 * 60 * 1000;

type CacheEntry = { plan: BackendPlan; at: number };

/** Last plans per request (farm + language), newest first, at most 4. */
function readCache(): Record<string, CacheEntry> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null");
    return saved && typeof saved === "object" && saved.entries ? saved.entries : {};
  } catch {
    return {};
  }
}

function readCachedPlan(body: string): CacheEntry | null {
  return readCache()[body] ?? null;
}

function writeCachedPlan(body: string, plan: BackendPlan) {
  try {
    const kept = Object.entries(readCache())
      .filter(([k]) => k !== body)
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, 3);
    const entries = Object.fromEntries([[body, { plan, at: Date.now() }], ...kept]);
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ entries }));
  } catch {
    /* storage full or blocked */
  }
}

/**
 * Fetches today's plan once for the whole app and re-fetches when the
 * language or the saved farm changes. Falls back to the Sahiwal sample.
 */
export function PlanProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n();
  const farm = useFarm();
  const [raw, setRaw] = useState<BackendPlan | null>(null);
  const [status, setStatus] = useState<PlanStatus>(API_URL ? "loading" : "sample");
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [nonce, setNonce] = useState(0);

  const body = useMemo(() => JSON.stringify(buildPlanRequest(farm, locale)), [farm, locale]);

  useEffect(() => {
    if (!API_URL) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    const started = performance.now();
    let cancelled = false;

    // Defer state updates so they aren't set synchronously inside the effect.
    // The agents take ~10 s, so a recent plan for this same farm is shown at
    // once and quietly replaced; the sample farm never flashes for a farmer.
    const raf = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const cached = readCachedPlan(body);
      if (cached && Date.now() - cached.at < FRESH_MS) {
        setRaw(cached.plan);
        setStatus("live");
        return;
      }
      setStatus((s) => (s === "live" ? s : "loading"));
    });

    fetchPlan(JSON.parse(body), controller.signal)
      .then((plan) => {
        if (cancelled) return;
        setRaw(plan);
        setElapsedMs(Math.round(performance.now() - started));
        setStatus("live");
        writeCachedPlan(body, plan);
      })
      .catch(() => {
        if (cancelled) return;
        // No signal in the field: fall back to the last plan we got for this farm.
        const cached = readCachedPlan(body);
        if (cached) {
          setRaw(cached.plan);
          setStatus("offline");
          return;
        }
        setStatus((s) => (s === "live" ? s : "error"));
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [body, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  const value = useMemo<PlanContextValue>(
    () => ({
      status,
      recommendation: raw ? mapPlan(raw) : SAHIWAL_DEMO_STATE.recommendation,
      raw,
      elapsedMs,
      refresh,
    }),
    [status, raw, elapsedMs, refresh],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlan must be used inside PlanProvider");
  return ctx;
}
