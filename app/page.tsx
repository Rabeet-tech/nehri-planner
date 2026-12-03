"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SAHIWAL_DEMO_STATE, type Dictionary, type Locale } from "@/i18n";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { AlertTriangleIcon, WheatIcon } from "@/components/Icons";
import { useI18n } from "@/components/LanguageProvider";
import { PaniKhataTank } from "@/components/PaniKhataTank";
import { usePlan } from "@/components/PlanProvider";
import { PlanStatusChip } from "@/components/PlanStatusChip";
import { TurnCountdown } from "@/components/TurnCountdown";
import { VerdictCard } from "@/components/VerdictCard";
import { WeekStrip } from "@/components/WeekStrip";
import { clearEverything, hoursUntilTurn, to24h } from "@/lib/farmProfile";
import { ty } from "@/lib/type";
import { useFarmView } from "@/lib/useFarmView";

/**
 * Screen 1 — Today (آج).
 * New visitors go to /welcome first. Someone who chose the sample sees the
 * Sahiwal farm, clearly marked. A farmer sees only their own farm: their crops,
 * real weather for their district, and advice only when the agents answered.
 */
export default function TodayPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const { visitor, farm, isSample, forecast, tanks } = useFarmView();
  const plan = usePlan();
  const state = SAHIWAL_DEMO_STATE;
  const o = t.onboarding;
  const q = locale === "en" ? "?lang=en" : "";

  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setNow(new Date()));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (visitor === "new") router.replace(`/welcome${q}`);
  }, [visitor, router, q]);

  if (visitor === "unknown" || visitor === "new") {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" aria-busy="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={72} height={72} className="rounded-[20px] opacity-90" />
      </div>
    );
  }

  const liveTurn = plan.status === "live" || plan.status === "offline" ? plan.raw?.next_turn : null;
  const period = (p: string) => (locale === "en" ? `${p.toLowerCase()},` : p);
  const turnProps = farm
    ? {
        turnTime: `${farm.turn.hour}:${String(farm.turn.minute).padStart(2, "0")}`,
        durationMin: farm.turn.durationMin,
        hoursUntilTurn: now ? hoursUntilTurn(farm.turn, now) : 0,
        dayLabel: `${o.days[farm.turn.day]} ${period(o.turn.periods[farm.turn.period])}`,
        ampm: ampmOf(to24h(farm.turn)),
      }
    : liveTurn?.next_turn_at
      ? {
          turnTime: formatTurnTime(liveTurn.start_time),
          durationMin: liveTurn.duration_min,
          hoursUntilTurn: now
            ? Math.max(0, Math.round((new Date(liveTurn.next_turn_at).getTime() - now.getTime()) / 3_600_000))
            : state.farmer.hoursUntilTurn,
          dayLabel: liveDayLabel(liveTurn.day, liveTurn.start_time, o, locale),
          ampm: ampmOf(liveTurn.start_time),
        }
      : {
          turnTime: state.farmer.canalTurnTime,
          durationMin: state.farmer.canalTurnDurationMin,
          hoursUntilTurn: state.farmer.hoursUntilTurn,
        };

  const hasAdvice = plan.status === "live" || plan.status === "offline";

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-5 pb-28 flex flex-col gap-4">
      <Header acres={farm ? farm.acres : state.farmer.totalAcres} />

      <main className="flex flex-col gap-4">
        {isSample && (
          <section className="rounded-[20px] bg-wheat/15 border border-wheat/50 p-3.5 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-wheat text-white icon-well inline-flex items-center justify-center shrink-0">
                <WheatIcon className="w-5 h-5" />
              </span>
              <span className="flex flex-col flex-1 min-w-0">
                <span className={`font-bold text-ink ${ty(locale, "small")}`}>{t.today.sampleTitle}</span>
                <span className={`text-ink-muted ${ty(locale, "caption")}`}>{t.today.sampleBody}</span>
              </span>
            </div>
            <Link
              href={`/onboarding${q}`}
              className={`self-stretch min-h-11 rounded-[14px] bg-ink text-white font-bold inline-flex items-center justify-center px-4 active:scale-[0.98] transition-transform ${ty(locale, "small")}`}
            >
              {t.today.sampleCta}
            </Link>
          </section>
        )}

        <PlanStatusChip />
        <div id="verdict">
          {isSample || hasAdvice ? (
            <VerdictCard recommendation={plan.recommendation} />
          ) : plan.status === "loading" ? (
            <section className="apple-card rounded-[24px] p-5 flex items-center gap-3" aria-busy="true">
              <span className="w-10 h-10 rounded-full bg-wheat/20 animate-pulse shrink-0" />
              <p className={`text-ink-muted ${ty(locale, "small")}`}>{t.today.loadingTitle}</p>
            </section>
          ) : (
            <section className="apple-card rounded-[24px] p-5 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-alert-fill text-alert inline-flex items-center justify-center shrink-0">
                  <AlertTriangleIcon className="w-5 h-5" />
                </span>
                <div className="flex flex-col min-w-0">
                  <p className={`font-bold text-ink ${ty(locale, "heading")}`}>{t.today.noAdviceTitle}</p>
                  <p className={`text-ink-muted ${ty(locale, "small")}`}>{t.today.noAdviceBody}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={plan.refresh}
                className={`self-start min-h-11 px-4 rounded-[14px] tactile-keycap text-ink font-bold cursor-pointer ${ty(locale, "small")}`}
              >
                {t.today.retry}
              </button>
            </section>
          )}
        </div>

        <div id="turn">
          <TurnCountdown {...turnProps} />
        </div>

        <div className="flex flex-col gap-1">
          <WeekStrip days={forecast.days} />
          <span className={`px-2 text-ink-muted ${ty(locale, "micro")}`}>
            {forecast.status === "live" ? t.today.weatherLive : t.today.weatherSample}
          </span>
        </div>

        <section id="fields" className="flex flex-col gap-2.5">
          <h2 className={`font-bold text-ink px-1 ${ty(locale, "heading")}`}>{t.tanks.sectionTitle}</h2>
          <div className={`grid gap-3 ${tanks.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {tanks.map((tank) => (
              <PaniKhataTank
                key={tank.id}
                tank={tank}
                href={`/field?crop=${tank.id}${locale === "en" ? "&lang=en" : ""}`}
              />
            ))}
          </div>
        </section>

        <div className="flex items-center justify-center gap-4 pt-2">
          {farm && (
            <Link href={`/onboarding${q}`} className={`min-h-11 inline-flex items-center text-water font-bold ${ty(locale, "caption")}`}>
              {t.today.editFarm}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              clearEverything();
              router.replace(`/welcome${q}`);
            }}
            className={`min-h-11 text-ink-muted underline underline-offset-4 cursor-pointer ${ty(locale, "caption")}`}
          >
            {t.today.startOver}
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

/** "02:30" -> "AM", "19:00" -> "PM". */
function ampmOf(hhmm: string): "AM" | "PM" {
  return Number(hhmm.split(":")[0]) < 12 ? "AM" : "PM";
}

/** "02:30" (24h) -> "2:30" (farmers say the hour, with night/morning/evening). */
function formatTurnTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
}

const EN_DAYS: Record<string, keyof Dictionary["onboarding"]["days"]> = {
  monday: "mon", tuesday: "tue", wednesday: "wed", thursday: "thu", friday: "fri", saturday: "sat", sunday: "sun",
};

function liveDayLabel(day: string, hhmm: string, o: Dictionary["onboarding"], locale: Locale): string {
  const key = EN_DAYS[day.toLowerCase()] ?? "tue";
  const h = Number(hhmm.split(":")[0]);
  const p = h < 6 || h >= 20 ? "night" : h < 16 ? "morning" : "evening";
  return `${o.days[key]} ${locale === "en" ? `${o.turn.periods[p].toLowerCase()},` : o.turn.periods[p]}`;
}
