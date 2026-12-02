"use client";

import React from "react";
import type { AgentTraceStep } from "@/i18n";
import { ty } from "@/lib/type";
import { CheckIcon } from "./Icons";
import { Bdi, BdiText, Tpl, useI18n } from "./LanguageProvider";

interface AgentStepProps {
  step: AgentTraceStep;
  /** Draw the connector line down to the next step. */
  connected?: boolean;
}

/** One agent in the decision chain: number, finding, and the numbers behind it. */
export function AgentStep({ step, connected = false }: AgentStepProps) {
  const { locale, t } = useI18n();
  const title = step.title[locale].replace(/^\d+\.\s*/, "");

  return (
    <li className="relative flex gap-3">
      {/* Number rail */}
      <div className="flex flex-col items-center shrink-0 pt-4">
        <span className="w-9 h-9 rounded-full tactile-circle text-white font-sans font-bold text-[15px] inline-flex items-center justify-center z-10">
          <Bdi>{step.stepNumber}</Bdi>
        </span>
        {connected && <span className="flex-1 w-0.5 mt-1 -mb-3 bg-water/25 rounded-full" aria-hidden="true" />}
      </div>

      <article className="apple-card rounded-[20px] p-4 flex flex-col gap-2.5 flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-bold text-ink ${ty(locale, "heading")}`}>{title}</h3>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-full bg-turn-fill text-turn px-2 py-0.5 font-bold whitespace-nowrap ${ty(locale, "micro")}`}
          >
            <CheckIcon className="w-3.5 h-3.5" />
            {step.ms ? (
              <Tpl text={t.trace.durationLine} values={{ s: (step.ms / 1000).toFixed(1) }} />
            ) : (
              t.trace.statusDone
            )}
          </span>
        </div>

        <p className={`text-ink-muted ${ty(locale, "small")}`}>
          <BdiText text={step.summary[locale]} />
        </p>

        {step.metrics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {step.metrics.map((metric, idx) => (
              <div key={idx} className="apple-soft rounded-[12px] px-2.5 py-1 inline-flex items-center gap-1.5">
                <span className={`text-ink-muted ${ty(locale, "micro")}`}>{metric.label[locale]}</span>
                {typeof metric.value === "string" ? (
                  <Bdi className="text-[13px] font-bold text-ink">{metric.value}</Bdi>
                ) : (
                  <span className={`font-bold text-ink ${ty(locale, "caption")}`}>
                    <BdiText text={metric.value[locale]} />
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {step.finding && (
          <p dir="ltr" className="rounded-[10px] bg-surface-low px-2.5 py-1.5 font-sans text-[12px] leading-[1.45] text-ink text-left">
            {step.finding}
          </p>
        )}

        {step.agent && (
          <code dir="ltr" className="self-start font-mono text-[11px] text-ink-muted/80">
            {step.agent}
          </code>
        )}
      </article>
    </li>
  );
}
