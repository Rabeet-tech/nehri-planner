"use client";

import React from "react";
import Link from "next/link";
import type { CropTankData } from "@/i18n";
import { ty } from "@/lib/type";
import { CropIcon } from "./CropIcon";
import { Bdi, Tpl, useI18n } from "./LanguageProvider";
import { WaterTank } from "./WaterTank";
import { daysText } from "@/lib/fieldTanks";

interface PaniKhataTankProps {
  tank: CropTankData;
  /** When set, the whole card becomes a link to the field's detail screen. */
  href?: string;
}

/** Compact field card for the Today screen's two-column Pani Khata grid. */
export function PaniKhataTank({ tank, href }: PaniKhataTankProps) {
  const { locale, t } = useI18n();
  const isWater = tank.variant === "water";

  const body = (
    <>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-8 h-8 rounded-full icon-well inline-flex items-center justify-center shrink-0 ${
            isWater ? "bg-water-fill text-water" : "bg-run-fill text-run"
          }`}
        >
          <CropIcon crop={tank.id} className="w-[18px] h-[18px]" />
        </span>
        <div className="flex flex-col min-w-0">
          <h3 className={`font-bold text-ink ${ty(locale, "heading")}`}>
            {t.tanks.crops[tank.id]}
          </h3>
          <span className={`text-ink-muted ${ty(locale, "micro")}`}>
            <Tpl
              text={tank.estimate ? t.tanks.acresApprox : t.tanks.acresStageLine}
              values={{ n: tank.acres }}
            />
          </span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2">
        <WaterTank
          percent={tank.moisturePercent}
          stressPercent={tank.stressThresholdPercent}
          variant={tank.variant}
          sizeClass="w-14 h-24"
          stressLabel={t.tanks.stressLabel}
        />
        <div className="flex flex-col items-end gap-1 text-end min-w-0">
          {tank.estimate && (
            <span className={`rounded-full apple-soft px-2 text-ink-muted ${ty(locale, "micro")}`}>
              {t.tanks.estimate}
            </span>
          )}
          <span
            className={`font-sans text-[26px] font-bold tabular-nums leading-none ${
              isWater ? "text-water" : "text-run"
            }`}
          >
            <Bdi>{tank.moisturePercent}%</Bdi>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className={`text-ink font-medium ${ty(locale, "caption")}`}>
          <Tpl text={t.tanks.moistureDaysLine} values={{ n: daysText(tank) }} />
        </span>
        <span className={`inline-flex items-center gap-1.5 text-alert font-bold ${ty(locale, "micro")}`}>
          <span className="w-3 border-t-2 border-dashed border-alert inline-block shrink-0" />
          <span>
            <Tpl text={t.tanks.stressLine} values={{ pct: `${tank.stressThresholdPercent}%` }} />
          </span>
        </span>
      </div>
    </>
  );

  const cardClass = "apple-card rounded-[20px] p-3.5 flex flex-col gap-3 h-full";

  if (href) {
    return (
      <Link
        href={href}
        className={`${cardClass} transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-water`}
      >
        {body}
      </Link>
    );
  }
  return <article className={cardClass}>{body}</article>;
}
