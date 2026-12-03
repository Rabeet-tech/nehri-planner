"use client";

import React from "react";
import { ty } from "@/lib/type";
import { CanalGateIcon } from "./Icons";
import { Tpl, useI18n } from "./LanguageProvider";

interface TurnCountdownProps {
  turnTime: string;
  durationMin: number;
  hoursUntilTurn: number;
  /** Overrides the demo "منگل رات" when the farmer has set up their own turn. */
  dayLabel?: string;
  /** English only: the turn's clock half ("2:30 AM" at night, "7:00 PM" in the evening). */
  ampm?: "AM" | "PM";
}

export function TurnCountdown({
  turnTime,
  durationMin,
  hoursUntilTurn,
  dayLabel,
  ampm = "AM",
}: TurnCountdownProps) {
  const { locale, t } = useI18n();
  const days = Math.floor(hoursUntilTurn / 24);
  const hours = hoursUntilTurn % 24;

  return (
    <section className="apple-card rounded-[20px] p-4 flex items-center gap-3.5">
      <span className="w-12 h-12 rounded-full bg-turn-fill text-turn icon-well inline-flex items-center justify-center shrink-0">
        <CanalGateIcon className="w-6 h-6" />
      </span>

      <div className="flex flex-col min-w-0 flex-1">
        <span className={`text-ink-muted ${ty(locale, "caption")}`}>
          {t.turn.nextTurnLabel}
        </span>
        <p className={`font-bold text-ink ${ty(locale, "heading")}`}>
          {dayLabel ?? t.turn.dayName}{" "}
          <span className="whitespace-nowrap">
            <Tpl text={t.turn.timeLine} values={{ time: turnTime, ampm }} />
          </span>
        </p>
        <p className={`text-ink-muted ${ty(locale, "caption")}`}>
          <Tpl text={t.turn.countdownLine} values={{ d: days, h: hours }} />
          <span aria-hidden="true"> · </span>
          <span className="text-turn font-bold">
            <Tpl text={t.turn.durationLine} values={{ min: durationMin }} />
          </span>
        </p>
      </div>
    </section>
  );
}
