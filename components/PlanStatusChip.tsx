"use client";

import React from "react";
import { ty } from "@/lib/type";
import { useI18n } from "./LanguageProvider";
import { usePlan } from "./PlanProvider";

/** Small honest label: is this a live agent run or the sample farm? */
export function PlanStatusChip() {
  const { locale, t } = useI18n();
  const { status, raw, refresh } = usePlan();

  const dot =
    status === "live" ? "bg-turn" : status === "offline" ? "bg-wheat" : status === "loading" ? "bg-wheat animate-pulse" : status === "error" ? "bg-alert" : "bg-outline";
  const label =
    status === "live"
      ? raw?.mock_ai
        ? `${t.plan.live} · ${t.plan.testMode}`
        : t.plan.live
      : status === "offline"
        ? t.plan.offline
        : status === "loading"
        ? t.plan.loading
        : status === "error"
          ? t.plan.error
          : t.plan.sample;

  return (
    <button
      type="button"
      onClick={status === "error" || status === "offline" ? refresh : undefined}
      className={`self-start inline-flex items-center gap-1.5 rounded-full apple-soft px-2.5 py-0.5 text-ink-muted ${
        status === "error" || status === "offline" ? "cursor-pointer" : "cursor-default"
      } ${ty(locale, "micro")}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      {label}
    </button>
  );
}
