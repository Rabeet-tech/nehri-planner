"use client";

import React from "react";
import { SAHIWAL_DEMO_STATE } from "@/i18n";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { useI18n } from "@/components/LanguageProvider";
import { PaniKhataTank } from "@/components/PaniKhataTank";
import { TurnCountdown } from "@/components/TurnCountdown";
import { VerdictCard } from "@/components/VerdictCard";
import { WeekStrip } from "@/components/WeekStrip";
import { ty } from "@/lib/type";

export default function TodayPage() {
  const { locale, t } = useI18n();
  const state = SAHIWAL_DEMO_STATE;

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-5 pb-28 flex flex-col gap-4">
      <Header acres={state.farmer.totalAcres} />

      <main className="flex flex-col gap-4">
        <div id="verdict">
          <VerdictCard recommendation={state.recommendation} />
        </div>

        <div id="turn">
          <TurnCountdown
            turnTime={state.farmer.canalTurnTime}
            durationMin={state.farmer.canalTurnDurationMin}
            hoursUntilTurn={state.farmer.hoursUntilTurn}
          />
        </div>

        <WeekStrip days={state.weatherStrip} />

        <section id="fields" className="flex flex-col gap-2.5">
          <h2 className={`font-bold text-ink px-1 ${ty(locale, "heading")}`}>
            {t.tanks.sectionTitle}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {state.tanks.map((tank) => (
              <PaniKhataTank
                key={tank.id}
                tank={tank}
                href={`/field?crop=${tank.id}${locale === "en" ? "&lang=en" : ""}`}
              />
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
