"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CropTankData } from "@/i18n";
import { CropIcon } from "@/components/CropIcon";
import { BottomNav } from "@/components/BottomNav";
import { CanalGateIcon, RainIcon, SunIcon, TubewellOnIcon } from "@/components/Icons";
import { Bdi, fillTpl, Tpl, useI18n } from "@/components/LanguageProvider";
import { TopBar } from "@/components/TopBar";
import { WaterTank } from "@/components/WaterTank";
import { ty } from "@/lib/type";
import { useFarmView } from "@/lib/useFarmView";
import { daysText } from "@/lib/fieldTanks";

type CropId = CropTankData["id"];

/**
 * Screen — Field Water Tank (پانی کھاتہ).
 * One field's soil moisture as a tank, the stress line, and what filled and
 * drained it this week. ?crop=wheat | sugarcane
 */
export default function FieldPage() {
  const { locale, t } = useI18n();
  const params = useSearchParams();
  const { tanks } = useFarmView();
  const requested = params.get("crop");
  const tank = tanks.find((x) => x.id === requested) ?? tanks[0];

  const isWater = tank.variant === "water";
  const cropName = t.tanks.crops[tank.id];
  const currentMm = Math.round((tank.moisturePercent / 100) * tank.capacityMm);
  const stressMm = Math.round((tank.stressThresholdPercent / 100) * tank.capacityMm);
  const net = tank.balance.canal + tank.balance.rain + tank.balance.tubewell + tank.balance.et;

  const hrefFor = (id: CropId) => `/field?crop=${id}${locale === "en" ? "&lang=en" : ""}`;
  const advice = tank.estimate
    ? fillTpl(isWater ? t.field.adviceOk : t.field.adviceLow, { crop: cropName })
    : t.field.advice[tank.id];

  const scale = [tank.capacityMm, Math.round(tank.capacityMm * 0.75), Math.round(tank.capacityMm * 0.5), stressMm];

  const allRows: { key: keyof typeof tank.balance; icon: React.ReactNode; label: string }[] = [
    { key: "canal", icon: <CanalGateIcon className="w-5 h-5 text-turn" />, label: t.field.canal },
    { key: "rain", icon: <RainIcon className="w-5 h-5 text-water" />, label: t.field.rain },
    { key: "tubewell", icon: <TubewellOnIcon className="w-5 h-5 text-run" />, label: t.field.tubewell },
    { key: "et", icon: <SunIcon className="w-5 h-5 text-wheat" />, label: t.field.et },
  ];
  // For the farmer's own fields we only know the forecast rain and crop use;
  // canal and tubewell amounts aren't measured, so they aren't shown as numbers.
  const rows = tank.estimate ? allRows.filter((r) => r.key === "rain" || r.key === "et") : allRows;

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-4 pb-28 flex flex-col gap-4">
      <TopBar backHref="/#fields" />

      <header className="flex items-center gap-3 px-1">
        <span
          className={`w-12 h-12 rounded-full icon-well inline-flex items-center justify-center shrink-0 ${
            isWater ? "bg-water-fill text-water" : "bg-run-fill text-run"
          }`}
        >
          <CropIcon crop={tank.id} className="w-6 h-6" />
        </span>
        <div className="flex flex-col min-w-0">
          <h1 className={`font-bold text-ink ${ty(locale, "title")}`}>
            <Tpl text={t.field.titleLine} values={{ crop: cropName }} plainKeys={["crop"]} />
          </h1>
          <span className={`text-ink-muted ${ty(locale, "caption")}`}>
            <Tpl
              text={t.field.metaLine}
              values={{ n: tank.acres, stage: tank.growth ? t.tanks.growth[tank.growth] : t.tanks.stage[tank.id] }}
              plainKeys={["stage"]}
            />
          </span>
        </div>
      </header>

      {/* Field switcher */}
      <div role="tablist" className="apple-soft rounded-full p-1 grid grid-cols-2 gap-1">
        {tanks.map((x) => {
          const active = x.id === tank.id;
          return (
            <Link
              key={x.id}
              role="tab"
              aria-selected={active}
              href={hrefFor(x.id)}
              replace
              scroll={false}
              className={`min-h-11 rounded-full inline-flex items-center justify-center gap-1.5 transition-all ${
                active ? "tactile-keycap text-ink font-bold" : "text-ink-muted"
              } ${ty(locale, "caption")}`}
            >
              {t.tanks.crops[x.id]}
              <Bdi className="text-[12px] opacity-70">{x.moisturePercent}%</Bdi>
            </Link>
          );
        })}
      </div>

      {/* The tank */}
      <section className="apple-card rounded-[24px] p-5 flex flex-col items-center gap-4">
        <span className={`text-ink-muted ${ty(locale, "caption")}`}>{t.field.tankLabel}</span>

        <div dir="ltr" className="flex items-stretch gap-3">
          {/* Sight-glass scale */}
          <div className="relative w-12 h-60" aria-hidden="true">
            {scale.map((mm) => (
              <span
                key={mm}
                className={`absolute end-0 translate-y-1/2 font-sans text-[11px] tabular-nums whitespace-nowrap ${
                  mm === stressMm ? "text-alert font-bold" : "text-ink-muted"
                }`}
                style={{ bottom: `${(mm / tank.capacityMm) * 100}%` }}
              >
                {mm} mm
              </span>
            ))}
          </div>

          <WaterTank
            percent={tank.moisturePercent}
            stressPercent={tank.stressThresholdPercent}
            variant={tank.variant}
            sizeClass="w-28 h-60"
            stressLabel={t.tanks.stressLabel}
          />

          <div className="relative w-12 h-60">
            <span
              className={`absolute start-0 translate-y-1/2 font-sans text-[22px] font-bold tabular-nums ${
                isWater ? "text-water" : "text-run"
              }`}
              style={{ bottom: `${Math.min(92, tank.moisturePercent)}%` }}
            >
              {tank.moisturePercent}%
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <p className={`font-bold text-ink ${ty(locale, "heading")}`}>
            <Tpl
              text={t.field.enoughFor}
              values={{ n: daysText(tank) }}
              valueClassName={isWater ? "text-water" : "text-run"}
            />
          </p>
          <span className={`inline-flex items-center gap-1.5 text-alert font-bold ${ty(locale, "micro")}`}>
            <span className="w-4 border-t-2 border-dashed border-alert" aria-hidden="true" />
            <Tpl text={t.tanks.stressLine} values={{ pct: `${stressMm} mm` }} />
          </span>
          <span className="sr-only">{currentMm} mm</span>
        </div>
      </section>

      {/* Advice for this field */}
      <section
        className={`rounded-[20px] p-4 border flex flex-col gap-1 ${
          isWater ? "bg-skip-fill border-skip/25" : "bg-turn-fill border-turn/30"
        }`}
      >
        <span className={`font-bold ${isWater ? "text-skip" : "text-turn"} ${ty(locale, "micro")}`}>
          {t.field.adviceTitle}
        </span>
        <p className={`text-ink ${ty(locale, "small")}`}>{advice}</p>
        {tank.estimate && (
          <p className={`text-ink-muted ${ty(locale, "micro")}`}>{t.field.estimateNote}</p>
        )}
      </section>

      {/* What filled and drained it */}
      <section className="apple-card rounded-[20px] p-4 flex flex-col">
        <h2 className={`font-bold text-ink pb-1 ${ty(locale, "heading")}`}>{t.field.balanceTitle}</h2>
        <ul className="flex flex-col divide-y divide-outline-variant">
          {rows.map((row) => {
            const v = tank.balance[row.key];
            return (
              <li key={row.key} className="flex items-center justify-between gap-3 py-2.5 min-h-12">
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full apple-soft inline-flex items-center justify-center shrink-0">
                    {row.icon}
                  </span>
                  <span className={`text-ink ${ty(locale, "small")}`}>{row.label}</span>
                </span>
                <Bdi
                  className={`text-[15px] font-bold whitespace-nowrap ${
                    v > 0 ? "text-turn" : v < 0 ? "text-alert" : "text-ink-muted"
                  }`}
                >
                  {v > 0 ? `+${v}` : v === 0 ? "0" : `−${Math.abs(v)}`} mm
                </Bdi>
              </li>
            );
          })}
          <li className="flex items-center justify-between gap-3 pt-3">
            <span className={`font-bold text-ink ${ty(locale, "small")}`}>{t.field.net}</span>
            <Bdi className={`text-[17px] font-bold ${net >= 0 ? "text-turn" : "text-alert"}`}>
              {net >= 0 ? `+${net}` : `−${Math.abs(net)}`} mm
            </Bdi>
          </li>
        </ul>
      </section>

      <BottomNav />
    </div>
  );
}
