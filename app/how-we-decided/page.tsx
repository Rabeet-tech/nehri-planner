"use client";

import React, { useId, useState } from "react";
import { SAHIWAL_DEMO_STATE } from "@/i18n";
import { usePlan } from "@/components/PlanProvider";
import { PlanStatusChip } from "@/components/PlanStatusChip";
import { VERDICT_THEME } from "@/lib/verdictTheme";
import { AgentStep } from "@/components/AgentStep";
import { BottomNav } from "@/components/BottomNav";
import { ChevronIcon, CodeIcon } from "@/components/Icons";
import { Tpl, useI18n } from "@/components/LanguageProvider";
import { SpeakButton } from "@/components/SpeakButton";
import { TopBar } from "@/components/TopBar";
import { ty } from "@/lib/type";

/**
 * Screen 3 — How We Decided.
 * Opens the agent chain: Schedule & Weather -> Crop Water-Need -> Action & Alert,
 * then shows the raw trace so judges can see the agents really ran.
 */
export default function HowWeDecidedPage() {
  const { locale, t } = useI18n();
  const plan = usePlan();
  const rec = plan.recommendation;
  const theme = VERDICT_THEME[rec.action];
  const [showRaw, setShowRaw] = useState(false);
  const rawId = useId();

  const totalSeconds = (rec.trace.reduce((sum, s) => sum + (s.ms ?? 0), 0) / 1000).toFixed(1);
  const headline = t.verdict[rec.action].headline;
  // Spoken "why": the plain-language reason, never the agents' technical log lines.
  const why = rec.why?.[locale] ?? rec.reason[locale];

  const sampleTrace = {
    verdict: SAHIWAL_DEMO_STATE.recommendation.action,
    recommended_hours: rec.hours,
    saving: rec.saving,
    trace: rec.trace.map((s) => ({
      agent: s.agent,
      finding: s.summary.en,
      metrics: Object.fromEntries(
        s.metrics.map((m) => [m.label.en, typeof m.value === "string" ? m.value : m.value.en]),
      ),
      ms: s.ms,
    })),
  };
  const rawTrace = plan.raw ?? sampleTrace;

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-4 pb-28 flex flex-col gap-4">
      <TopBar />

      <header className="flex flex-col gap-1 px-1">
        <h1 className={`font-bold text-ink ${ty(locale, "title")}`}>{t.howWeDecided.title}</h1>
        <p className={`text-ink-muted ${ty(locale, "small")}`}>{t.howWeDecided.subtitle}</p>
      </header>

      {/* Final verdict, small */}
      <section className={`rounded-[20px] border border-current/20 p-4 flex items-center gap-3 ${theme.fill}`}>
        <span className={`w-11 h-11 rounded-full text-white icon-well inline-flex items-center justify-center shrink-0 ${theme.solid}`}>
          <theme.Icon className="w-6 h-6" />
        </span>
        <div className="flex flex-col min-w-0">
          <span className={`${theme.ink} opacity-80 ${ty(locale, "micro")}`}>{t.howWeDecided.finalVerdictLabel}</span>
          <span className={`font-bold text-ink ${ty(locale, "heading")}`}>{headline}</span>
          {rec.saving.pkr > 0 && (
            <span className={`font-bold ${theme.text} ${ty(locale, "caption")}`}>
              <Tpl
                text={t.verdict.savingLine}
                values={{ pkr: rec.saving.pkr.toLocaleString("en-US"), litres: rec.saving.litres }}
              />
            </span>
          )}
        </div>
      </section>

      <div className="flex items-center justify-between gap-2 px-1">
        <p className={`text-ink-muted ${ty(locale, "caption")}`}>
          {Number(totalSeconds) > 0 ? (
            <Tpl text={t.howWeDecided.metaLine} values={{ n: rec.trace.length, s: totalSeconds }} />
          ) : (
            <Tpl text={t.howWeDecided.metaAgents} values={{ n: rec.trace.length }} />
          )}
        </p>
        <PlanStatusChip />
      </div>

      {/* The chain */}
      <ol className="flex flex-col gap-3">
        {rec.trace.map((step, i) => (
          <AgentStep key={step.id} step={step} connected={i < rec.trace.length - 1} />
        ))}
      </ol>

      <SpeakButton
        speechText={`${headline}. ${why}`}
        audioUrl={plan.status === "live" ? rec.audioUrl : null}
        variant="keycap"
        labelOverride={t.howWeDecided.listenSummary}
        className="w-full"
      />

      {/* Raw trace for judges */}
      <section className="apple-card rounded-[20px] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowRaw((v) => !v)}
          aria-expanded={showRaw}
          aria-controls={rawId}
          className="w-full min-h-14 px-4 py-3 flex items-center gap-3 text-start cursor-pointer"
        >
          <span className="w-9 h-9 rounded-full apple-soft text-ink inline-flex items-center justify-center shrink-0">
            <CodeIcon className="w-5 h-5" />
          </span>
          <span className="flex flex-col flex-1 min-w-0">
            <span className={`font-bold text-ink ${ty(locale, "small")}`}>
              {showRaw ? t.trace.hideDetails : t.trace.expandDetails} — {t.howWeDecided.rawTraceTitle}
            </span>
            <span className={`text-ink-muted ${ty(locale, "micro")}`}>{t.howWeDecided.rawTraceHint}</span>
          </span>
          <ChevronIcon
            className={`w-5 h-5 text-ink-muted shrink-0 transition-transform ${showRaw ? "rotate-90" : ""}`}
          />
        </button>
        {showRaw && (
          <pre
            id={rawId}
            dir="ltr"
            className="rise-in mx-3 mb-3 max-h-80 overflow-auto rounded-[14px] bg-ink text-[#E8F1EC] p-3 font-mono text-[11px] leading-[1.55] text-left"
          >
            {JSON.stringify(rawTrace, null, 2)}
          </pre>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
