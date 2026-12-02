"use client";

import React from "react";
import { CanalGateIcon } from "./Icons";
import { Bdi, useI18n } from "./LanguageProvider";

interface TurnCountdownProps {
  turnTime: string;
  durationMin: number;
  hoursUntilTurn: number;
}

export function TurnCountdown({
  turnTime,
  durationMin,
  hoursUntilTurn,
}: TurnCountdownProps) {
  const { locale, t } = useI18n();
  const days = Math.floor(hoursUntilTurn / 24);
  const hours = hoursUntilTurn % 24;

  return (
    <section className="apple-card rounded-[20px] p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-12 h-12 rounded-full bg-turn-fill text-turn icon-well inline-flex items-center justify-center shrink-0">
          <CanalGateIcon className="w-6 h-6" />
        </span>
        <div className="flex flex-col min-w-0">
          <p
            className={`font-bold text-ink ${
              locale === "ur"
                ? "font-urdu text-[17px] leading-[2.05]"
                : "font-sans text-[16px] leading-[1.35]"
            }`}
          >
            {t.turn.nextTurnLabel}: {t.turn.dayName} <Bdi>{turnTime}</Bdi>
          </p>
          <p
            className={`text-ink-muted ${
              locale === "ur"
                ? "font-urdu text-[14px] leading-[2.0]"
                : "font-sans text-[14px] leading-[1.4]"
            }`}
          >
            {t.turn.inPrefix} <Bdi>{days}</Bdi> {t.turn.days} <Bdi>{hours}</Bdi>{" "}
            {t.turn.hours} · <Bdi>{durationMin}</Bdi> {t.turn.minutes}
          </p>
        </div>
      </div>

      <span
        className={`shrink-0 rounded-full bg-turn-fill text-turn border border-turn/30 px-3 py-1 font-bold ${
          locale === "ur"
            ? "font-urdu text-[13px] leading-[1.8]"
            : "font-sans text-[12px] leading-[1.3]"
        }`}
      >
        {t.turn.canalBadge}
      </span>
    </section>
  );
}
