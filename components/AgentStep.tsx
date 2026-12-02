"use client";

import React from "react";
import type { AgentTraceStep } from "@/i18n";
import { CheckIcon } from "./Icons";
import { Bdi, BdiText, useI18n } from "./LanguageProvider";

interface AgentStepProps {
  step: AgentTraceStep;
}

export function AgentStep({ step }: AgentStepProps) {
  const { locale, t } = useI18n();

  return (
    <article className="apple-card rounded-[20px] p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-water text-white font-sans font-bold text-[14px] inline-flex items-center justify-center shrink-0">
            <Bdi>{step.stepNumber}</Bdi>
          </span>
          <h3
            className={`font-bold text-ink ${
              locale === "ur"
                ? "font-urdu text-[18px] leading-[2.0]"
                : "font-sans text-[17px] leading-[1.35]"
            }`}
          >
            {step.title[locale]}
          </h3>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 rounded-full bg-turn-fill text-turn px-2.5 py-0.5 font-bold ${
            locale === "ur"
              ? "font-urdu text-[12px] leading-[1.8]"
              : "font-sans text-[12px] leading-[1.3]"
          }`}
        >
          <CheckIcon className="w-3.5 h-3.5" />
          <span>{t.trace.statusDone}</span>
        </span>
      </div>

      <p
        className={`text-ink-muted ${
          locale === "ur"
            ? "font-urdu text-[15px] leading-[2.1]"
            : "font-sans text-[15px] leading-[1.5]"
        }`}
      >
        <BdiText text={step.summary[locale]} />
      </p>

      <div className="flex flex-wrap gap-2 pt-1">
        {step.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="apple-soft rounded-[12px] px-3 py-1.5 flex items-center gap-2"
          >
            <span
              className={`text-ink-muted ${
                locale === "ur"
                  ? "font-urdu text-[13px] leading-[1.9]"
                  : "font-sans text-[12px]"
              }`}
            >
              {metric.label[locale]}:
            </span>
            <Bdi className="text-[13px] font-bold text-ink">{metric.value}</Bdi>
          </div>
        ))}
      </div>
    </article>
  );
}
