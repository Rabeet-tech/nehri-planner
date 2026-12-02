"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SAHIWAL_DEMO_STATE } from "@/i18n";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { useI18n } from "@/components/LanguageProvider";
import { PaniKhataTank } from "@/components/PaniKhataTank";
import { TurnCountdown } from "@/components/TurnCountdown";
import { VerdictCard } from "@/components/VerdictCard";
import { WeekStrip } from "@/components/WeekStrip";
import { ty } from "@/lib/type";
import { WheatIcon } from "@/components/Icons";
import { hoursUntilTurn } from "@/lib/farmProfile";
import { useFarm } from "@/lib/useFarm";

export default function TodayPage() {
  const { locale, t } = useI18n();
  const state = SAHIWAL_DEMO_STATE;
  const farm = useFarm();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setNow(new Date()));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const o = t.onboarding;
  const turn = farm?.turn;
  const turnProps = turn
    ? {
        turnTime: `${turn.hour}:${String(turn.minute).padStart(2, "0")}`,
        durationMin: turn.durationMin,
        hoursUntilTurn: now ? hoursUntilTurn(turn, now) : state.farmer.hoursUntilTurn,
        dayLabel: `${o.days[turn.day]} ${o.turn.periods[turn.period]}${locale === "en" ? "," : ""}`,
      }
    : {
        turnTime: state.farmer.canalTurnTime,
        durationMin: state.farmer.canalTurnDurationMin,
        hoursUntilTurn: state.farmer.hoursUntilTurn,
      };

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-5 pb-28 flex flex-col gap-4">
      <Header acres={state.farmer.totalAcres} />

      <main className="flex flex-col gap-4">
        {!farm && (
          <Link
            href={`/onboarding${locale === "en" ? "?lang=en" : ""}`}
            className="rounded-[20px] bg-wheat/15 border border-wheat/50 p-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform"
          >
            <span className="w-10 h-10 rounded-full bg-wheat text-white icon-well inline-flex items-center justify-center shrink-0">
              <WheatIcon className="w-5 h-5" />
            </span>
            <span className="flex flex-col flex-1 min-w-0">
              <span className={`font-bold text-ink ${ty(locale, "small")}`}>{o.banner.title}</span>
              <span className={`text-ink-muted ${ty(locale, "micro")}`}>{o.banner.body}</span>
            </span>
            <span className={`shrink-0 rounded-full bg-ink text-white px-3 py-1 font-bold ${ty(locale, "micro")}`}>
              {o.banner.cta}
            </span>
          </Link>
        )}

        <div id="verdict">
          <VerdictCard recommendation={state.recommendation} />
        </div>

        <div id="turn">
          <TurnCountdown {...turnProps} />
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
