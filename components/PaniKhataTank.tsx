"use client";

import React, { useEffect, useState } from "react";
import type { CropTankData } from "@/i18n";
import { Bdi, useI18n } from "./LanguageProvider";

interface PaniKhataTankProps {
  tank: CropTankData;
}

export function PaniKhataTank({ tank }: PaniKhataTankProps) {
  const { locale, t } = useI18n();
  const [fillHeight, setFillHeight] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setFillHeight(tank.moisturePercent);
    });
    return () => window.cancelAnimationFrame(id);
  }, [tank.moisturePercent]);

  const isWater = tank.variant === "water";
  const cropName = t.tanks.crops[tank.id];
  const stageName = t.tanks.stage[tank.id];

  return (
    <article className="apple-card rounded-[20px] p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <h3
            className={`font-bold text-ink ${
              locale === "ur"
                ? "font-urdu text-[18px] leading-[2.0]"
                : "font-sans text-[17px] leading-[1.3]"
            }`}
          >
            {cropName}
          </h3>
          <span
            className={`text-ink-muted ${
              locale === "ur"
                ? "font-urdu text-[13px] leading-[1.9]"
                : "font-sans text-[12px] leading-[1.35]"
            }`}
          >
            <Bdi>{tank.acres}</Bdi> {t.tanks.acres} · {stageName}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Liquid Tank Vessel with Dashed Crop-Stress Line */}
        <div className="relative w-16 h-28 rounded-[14px] tank-vessel overflow-hidden flex flex-col justify-end shrink-0">
          <div
            className={`relative w-full transition-all duration-700 ease-out ${
              isWater ? "tank-fill-blue" : "tank-fill-run"
            }`}
            style={{ height: `${fillHeight}%` }}
          >
            <svg
              className={`absolute -top-1.5 inset-x-0 w-[120%] h-2.5 tank-wave ${
                isWater ? "text-water" : "text-run"
              }`}
              viewBox="0 0 64 10"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0 5 Q 16 1, 32 5 T 64 5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              />
            </svg>
          </div>

          {/* Dashed Crop-Stress Line */}
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-alert pointer-events-none"
            style={{ bottom: `${tank.stressThresholdPercent}%` }}
            aria-label={t.tanks.stressLabel}
          />
        </div>

        {/* Tank Readout */}
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className={`font-sans text-[24px] font-bold tabular-nums leading-none ${
              isWater ? "text-water" : "text-run"
            }`}
          >
            <Bdi>{tank.moisturePercent}%</Bdi>
          </span>

          <span
            className={`text-ink font-medium ${
              locale === "ur"
                ? "font-urdu text-[14px] leading-[2.0]"
                : "font-sans text-[13px] leading-[1.35]"
            }`}
          >
            <Bdi>{tank.daysRemaining}</Bdi> {t.tanks.moistureDays}
          </span>

          <span
            className={`inline-flex items-center gap-1 text-alert font-bold ${
              locale === "ur"
                ? "font-urdu text-[12px] leading-[1.8]"
                : "font-sans text-[11px] leading-[1.3]"
            }`}
          >
            <span className="w-3 border-t-2 border-dashed border-alert inline-block" />
            <span>
              {t.tanks.stressLabel} (<Bdi>{tank.stressThresholdPercent}%</Bdi>)
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
