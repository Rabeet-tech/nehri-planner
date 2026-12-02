"use client";

import React from "react";
import type { WeatherDay } from "@/i18n";
import { CloudIcon, DropletIcon, RainIcon, SunIcon } from "./Icons";
import { Bdi, Tpl, useI18n } from "./LanguageProvider";

interface WeekStripProps {
  days: WeatherDay[];
}

function WeatherConditionIcon({ condition }: { condition: WeatherDay["condition"] }) {
  switch (condition) {
    case "turn":
      return <DropletIcon className="w-5 h-5 text-turn" />;
    case "rain":
      return <RainIcon className="w-5 h-5 text-water" />;
    case "cloud":
      return <CloudIcon className="w-5 h-5 text-ink-muted" />;
    case "sun":
    default:
      return <SunIcon className="w-5 h-5 text-wheat" />;
  }
}

export function WeekStrip({ days }: WeekStripProps) {
  const { locale, t } = useI18n();

  return (
    <section className="apple-card rounded-[20px] p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span
          className={`text-ink-muted font-bold ${
            locale === "ur"
              ? "font-urdu text-[15px] leading-[2.0]"
              : "font-sans text-[14px] leading-[1.4]"
          }`}
        >
          <Tpl text={t.weather.title} values={{ n: days.length }} />
        </span>
        <span
          className={`text-turn font-bold ${
            locale === "ur"
              ? "font-urdu text-[13px] leading-[1.9]"
              : "font-sans text-[12px] leading-[1.3]"
          }`}
        >
          ● {t.weather.turnTag}
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((day) => {
          const isTurn = Boolean(day.isCanalTurn);
          const isRain = day.condition === "rain" && (day.rainMm ?? 0) >= 10;
          return (
            <div
              key={day.key}
              className={`py-2 px-0.5 rounded-[16px] flex flex-col items-center justify-between gap-1.5 ${
                isTurn
                  ? "bg-turn-fill ring-2 ring-turn icon-well"
                  : isRain
                    ? "bg-water-fill/70"
                    : ""
              }`}
            >
              <span
                className={`${
                  isTurn
                    ? "font-bold text-turn-ink"
                    : isRain
                      ? "font-bold text-water"
                      : "text-ink-muted"
                } ${
                  locale === "ur"
                    ? "font-urdu text-[12px] leading-[1.9]"
                    : "font-sans text-[12px] leading-[1.3]"
                }`}
              >
                {t.weather.days[day.key]}
              </span>

              <WeatherConditionIcon condition={day.condition} />

              <span
                className={`font-sans text-[12px] font-bold tabular-nums ${
                  isTurn
                    ? "text-turn-ink"
                    : isRain
                      ? "text-water"
                      : "text-ink"
                }`}
              >
                {day.rainMm ? (
                  <Bdi className="whitespace-nowrap">
                    {day.rainMm}
                    <span className="text-[9px] font-semibold ms-px">{t.weather.rainUnit}</span>
                  </Bdi>
                ) : (
                  <Bdi>{day.tempC}°</Bdi>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
