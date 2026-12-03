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
const CACHE_KEY = "nehri.lastPlan.v1";

function readCachedPlan(body: string): BackendPlan | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { body: string; plan: BackendPlan };
    return saved.body === body ? saved.plan : null;
  } catch {
    return null;
  }
}

function writeCachedPlan(body: string, plan: BackendPlan) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ body, plan }));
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

    // Defer the "loading" state so it isn't set synchronously inside the effect.
    const raf = window.requestAnimationFrame(() => {
      if (!cancelled) setStatus((s) => (s === "live" ? s : "loading"));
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
          setRaw(cached);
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
