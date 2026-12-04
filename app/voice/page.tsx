"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SAHIWAL_DEMO_STATE } from "@/i18n";
import { BottomNav } from "@/components/BottomNav";
import { HoldToTalk } from "@/components/HoldToTalk";
import { SparkIcon } from "@/components/Icons";
import { fillTpl, Tpl, useI18n } from "@/components/LanguageProvider";
import { SpeakButton } from "@/components/SpeakButton";
import { TopBar } from "@/components/TopBar";
import { usePlan } from "@/components/PlanProvider";
import { AGENT_FOR, routeAsk, type AskIntent } from "@/lib/askIntent";
import {
  addLedgerEntry,
  getLedgerServerSnapshot,
  getLedgerSnapshot,
  parseLedger,
  SEASON_SEED,
  subscribeLedger,
} from "@/lib/ledger";
import { PUMP, totalsForHours } from "@/lib/pump";
import { to24h } from "@/lib/farmProfile";
import { ty } from "@/lib/type";
import { useFarmView } from "@/lib/useFarmView";

interface Turn {
  id: number;
  said: string;
  intent: AskIntent;
  answer: string;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Screen 8 — Ask (بولیں).
 * Hold to talk in Urdu, Roman Urdu or English; the right agent answers in a
 * card that reads itself aloud. Answers that change something (a skip, a
 * soil report) update the ledger / plan.
 */
export default function VoicePage() {
  const { locale, t } = useI18n();
  const sample = SAHIWAL_DEMO_STATE;
  const rec = usePlan().recommendation;
  const { farm, turnDay, forecast, tanks } = useFarmView();
  // Answers talk about THIS farm: its thirstiest crop, its turn day, its weather.
  const thirstiest = useMemo(
    () => [...tanks].sort((a, b) => a.moisturePercent - b.moisturePercent)[0]?.id ?? "wheat",
    [tanks],
  );
  const turnDayName = locale === "en" ? t.weather.daysFull[turnDay] : t.onboarding.days[turnDay];
  const wettest = useMemo(
    () => forecast.days.reduce<(typeof forecast.days)[number] | null>(
      (best, d) => ((d.rainMm ?? 0) > (best?.rainMm ?? 0) ? d : best),
      null,
    ),
    [forecast],
  );
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement | null>(null);

  const raw = useSyncExternalStore(subscribeLedger, getLedgerSnapshot, getLedgerServerSnapshot);
  const seasonPkr = useMemo(() => {
    const hours = (farm ? parseLedger(raw) : [...parseLedger(raw), ...SEASON_SEED])
      .filter((e) => e.decision === "followed")
      .reduce((sum, e) => sum + e.hours, 0);
    return totalsForHours(hours, "diesel").pkr;
  }, [raw, farm]);

  const examples = t.voice.examples;
  // When the browser can't transcribe, walk through the demo script in order.
  const fallback = examples[Math.min(turns.length, examples.length - 1)];

  const answerFor = useCallback(
    (intent: AskIntent): string => {
      const a = t.voice.answers;
      switch (intent) {
        case "confirmSkip":
          return fillTpl(a.confirmSkip, { pkr: fmt(rec.saving.pkr) });
        case "override":
          return fillTpl(a.override, { hours: PUMP.typicalRunHours });
        case "soilDry":
          return fillTpl(a.soilDry, { crop: t.voice.cropObl[thirstiest], day: turnDayName });
        case "nextTurn":
          return farm
            ? fillTpl(a.nextTurn, {
                day: `${locale === "en" ? t.weather.daysFull[farm.turn.day] : t.onboarding.days[farm.turn.day]} ${
                  locale === "en"
                    ? t.onboarding.turn.periods[farm.turn.period].toLowerCase()
                    : t.onboarding.turn.periods[farm.turn.period]
                }`,
                time: `${farm.turn.hour}:${String(farm.turn.minute).padStart(2, "0")}${
                  locale === "en" ? (Number(to24h(farm.turn).slice(0, 2)) < 12 ? " AM" : " PM") : ""
                }`,
                min: farm.turn.durationMin,
              })
            : fillTpl(a.nextTurn, {
                day: locale === "en" ? "Tuesday night" : "منگل رات",
                time: `${sample.farmer.canalTurnTime}${locale === "en" ? " AM" : ""}`,
                min: sample.farmer.canalTurnDurationMin,
              });
        case "rain": {
          // Under 5 mm barely wets the soil (FAO-56 counts it as no effective rain).
          if (!wettest || (wettest.rainMm ?? 0) < 5) return a.noRain;
          const when =
            wettest.key === "today" ? t.voice.today : fillTpl(t.voice.onDay, { day: t.weather.daysFull[wettest.key] });
          const line = fillTpl(a.rain, { mm: Math.round(wettest.rainMm ?? 0), when });
          return rec.action === "skip" ? `${line} ${a.rainSkip}` : line;
        }
        case "savings":
          return fillTpl(a.savings, { pkr: fmt(seasonPkr) });
        default:
          return a.unknown;
      }
    },
    [farm, locale, t, sample.farmer.canalTurnDurationMin, sample.farmer.canalTurnTime, rec.saving.pkr, rec.action, seasonPkr, thirstiest, turnDayName, wettest],
  );

  const handle = useCallback(
    (said: string) => {
      const intent = routeAsk(said);
      if (intent === "confirmSkip") {
        addLedgerEntry({ decision: "followed", pkr: rec.saving.pkr, litres: rec.saving.litres, hours: PUMP.typicalRunHours });
      }
      if (intent === "override") {
        addLedgerEntry({ decision: "overridden", pkr: 0, litres: 0, hours: 0 });
      }
      setTurns((prev) => [...prev, { id: nextId.current++, said, intent, answer: answerFor(intent) }]);
    },
    [answerFor, rec.saving.litres, rec.saving.pkr],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length]);

  return (
    <div className="min-h-[100dvh] w-full max-w-[375px] mx-auto px-4 pt-4 pb-28 flex flex-col gap-4">
      <TopBar />

      <header className="flex flex-col gap-0.5 px-1">
        <h1 className={`font-bold text-ink ${ty(locale, "title")}`}>{t.voice.title}</h1>
        <p className={`text-ink-muted ${ty(locale, "caption")}`}>{t.voice.subtitle}</p>
      </header>

      {/* Conversation */}
      <section className="flex flex-col gap-3 flex-1" aria-live="polite">
        {turns.map((turn, i) => {
          const agent = AGENT_FOR[turn.intent];
          const latest = i === turns.length - 1;
          return (
            <div key={turn.id} className="flex flex-col gap-2 rise-in">
              {/* Farmer (trailing side) */}
              <div className="self-end max-w-[85%] rounded-[18px] rounded-ee-[6px] bg-water text-white px-4 py-2.5 shadow-sm">
                <span className={`block opacity-80 ${ty(locale, "micro")}`}>{t.voice.you}</span>
                <span className={ty(locale, "body")}>{turn.said}</span>
              </div>

              {/* App (leading side) */}
              <div className="self-start max-w-[92%] apple-card rounded-[18px] rounded-es-[6px] p-4 flex flex-col gap-2.5">
                <span className={`inline-flex items-center gap-1.5 text-water font-bold ${ty(locale, "micro")}`}>
                  <SparkIcon className="w-4 h-4" />
                  {t.voice.app}
                </span>
                <p className={`text-ink ${ty(locale, "body")}`}>{turn.answer}</p>

                {(turn.intent === "confirmSkip" || turn.intent === "soilDry") && (
                  <span
                    className={`self-start rounded-full px-2.5 py-0.5 font-bold ${
                      turn.intent === "confirmSkip" ? "bg-turn-fill text-turn" : "bg-run-fill text-run"
                    } ${ty(locale, "micro")}`}
                  >
                    {turn.intent === "confirmSkip" ? (
                      <Tpl
                        text={t.voice.ledgerChip}
                        values={{ pkr: locale === "ur" ? `+${fmt(rec.saving.pkr)}` : `+Rs ${fmt(rec.saving.pkr)}` }}
                      />
                    ) : (
                      <Tpl text={t.voice.changeChip} values={{ v: "+30", crop: t.tanks.crops[thirstiest] }} plainKeys={["crop"]} />
                    )}
                  </span>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {agent && (
                    <span className={`text-ink-muted ${ty(locale, "micro")}`}>
                      {t.voice.routedTo} <span className="font-bold">{t.voice.agents[agent]}</span>
                    </span>
                  )}
                  <SpeakButton
                    key={turn.id}
                    speechText={turn.answer}
                    variant="keycap"
                    size="sm"
                    autoPlay={latest}
                  />
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </section>

      {/* Examples */}
      <section className="flex flex-col gap-2">
        <span className={`px-1 text-ink-muted ${ty(locale, "micro")}`}>{t.voice.trySaying}</span>
        <div className="flex flex-wrap gap-2">
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => handle(ex)}
              className={`min-h-11 rounded-full tactile-keycap text-ink px-3.5 cursor-pointer active:scale-95 transition-transform ${ty(locale, "caption")}`}
            >
              {locale === "en" ? `“${ex}”` : `«${ex}»`}
            </button>
          ))}
        </div>
      </section>

      {/* Mic */}
      <div className="flex flex-col items-center pt-1">
        <HoldToTalk layout="hero" onResult={handle} fallbackText={fallback} idleLabel={t.voice.holdHint} />
      </div>

      <BottomNav />
    </div>
  );
}
