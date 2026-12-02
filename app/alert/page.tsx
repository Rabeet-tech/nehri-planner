"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { SAHIWAL_DEMO_STATE } from "@/i18n";
import { HoldToTalk } from "@/components/HoldToTalk";
import { BackIcon, CheckIcon, TubewellOffIcon, TubewellOnIcon } from "@/components/Icons";
import { LangSwitch } from "@/components/LangSwitch";
import { Tpl, useI18n } from "@/components/LanguageProvider";
import { VoiceNotePlayer } from "@/components/VoiceNotePlayer";
import { addLedgerEntry, removeLedgerEntry } from "@/lib/ledger";
import { classifyReply } from "@/lib/replyIntent";
import { ty } from "@/lib/type";

type Phase = "pending" | "confirmed" | "overridden";

const HOURS_BEFORE_TURN = 12;
const TYPICAL_RUN_HOURS = 3;

/**
 * Screen 2 — Night Alert.
 * What the farmer opens from the notification 12 hours before the canal turn:
 * one verdict, one voice note, and an answer by tap or by voice.
 */
export default function NightAlertPage() {
  const { locale, t } = useI18n();
  const rec = SAHIWAL_DEMO_STATE.recommendation;
  const pkr = rec.saving.pkr.toLocaleString("en-US");

  const [phase, setPhase] = useState<Phase>("pending");
  const [entryId, setEntryId] = useState<string | null>(null);
  const [heard, setHeard] = useState<{ text: string; unclear: boolean } | null>(null);

  const headline = t.verdict[rec.action].headline;
  const speechText = `${headline}. ${rec.reason[locale]}`;
  const langQuery = locale === "en" ? "?lang=en" : "";

  const confirm = useCallback(() => {
    const entry = addLedgerEntry({
      decision: "followed",
      pkr: rec.saving.pkr,
      litres: rec.saving.litres,
      hours: TYPICAL_RUN_HOURS,
    });
    setEntryId(entry.id);
    setPhase("confirmed");
  }, [rec.saving.litres, rec.saving.pkr]);

  const override = useCallback(() => {
    const entry = addLedgerEntry({ decision: "overridden", pkr: 0, litres: 0, hours: 0 });
    setEntryId(entry.id);
    setPhase("overridden");
  }, []);

  const undo = () => {
    if (entryId) removeLedgerEntry(entryId);
    setEntryId(null);
    setHeard(null);
    setPhase("pending");
  };

  const handleVoice = useCallback(
    (text: string) => {
      const intent = classifyReply(text);
      setHeard({ text, unclear: intent === "unclear" });
      if (intent === "confirm") confirm();
      if (intent === "override") override();
    },
    [confirm, override],
  );

  return (
    <div className="min-h-[100dvh] w-full max-w-[375px] mx-auto px-4 pt-4 pb-6 flex flex-col gap-4">
      {/* Top bar: back to Today + language */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/${langQuery}`}
          aria-label={t.alert.close}
          className="min-h-11 ps-2 pe-3.5 rounded-full tactile-keycap text-ink inline-flex items-center gap-1 active:scale-95 transition-transform"
        >
          <BackIcon className="w-5 h-5" />
          <span className={ty(locale, "caption")}>{t.nav.today}</span>
        </Link>
        <LangSwitch />
      </div>

      {/* Notification context */}
      <p
        className={`self-center inline-flex items-center gap-2 rounded-full bg-skip-fill text-skip-ink px-3.5 py-1 font-bold ${ty(locale, "caption")}`}
      >
        <span className="w-2 h-2 rounded-full bg-skip shrink-0" aria-hidden="true" />
        <span>
          <Tpl text={t.alert.contextLine} values={{ h: HOURS_BEFORE_TURN }} />
        </span>
      </p>

      {/* The verdict */}
      <main className="apple-card verdict-shadow-skip rounded-[24px] p-6 flex flex-col items-center text-center gap-4 rise-in">
        <span className="w-16 h-16 rounded-full bg-skip-fill text-skip icon-well inline-flex items-center justify-center">
          <TubewellOffIcon className="w-8 h-8" />
        </span>

        <h1 className={`font-bold text-ink text-balance ${ty(locale, "display")}`}>{headline}</h1>

        <p className={`text-ink-muted text-balance ${ty(locale, "body")}`}>
          <Tpl text={t.alert.subline} values={{ pkr }} valueClassName="font-bold text-skip" />
        </p>

        <VoiceNotePlayer speechText={speechText} audioUrl={rec.audioUrl} />
      </main>

      {/* What we heard (voice replies) */}
      {heard && (
        <div
          role="status"
          className={`rise-in rounded-[18px] px-4 py-3 flex flex-col gap-0.5 ${
            heard.unclear ? "bg-alert-fill text-alert-ink" : "apple-soft text-ink"
          }`}
        >
          <span className={`text-ink-muted ${ty(locale, "micro")}`}>{t.alert.youSaid}</span>
          <span className={`font-bold ${ty(locale, "small")}`}>«{heard.text}»</span>
          {heard.unclear && <span className={ty(locale, "caption")}>{t.alert.unclear}</span>}
        </div>
      )}

      {/* Answer */}
      <footer className="mt-auto flex flex-col gap-3">
        {phase === "pending" && (
          <>
            <button
              type="button"
              onClick={confirm}
              className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer ${ty(locale, "heading")}`}
            >
              <CheckIcon className="w-5 h-5 shrink-0" />
              {t.verdict.ok}
            </button>
            <button
              type="button"
              onClick={override}
              className={`w-full min-h-14 rounded-[18px] tactile-keycap text-ink font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer ${ty(locale, "body")}`}
            >
              <TubewellOnIcon className="w-5 h-5 shrink-0 text-run" />
              {t.verdict.overrideRun}
            </button>
            <HoldToTalk onResult={handleVoice} fallbackText={t.alert.simulatedReply} />
          </>
        )}

        {phase !== "pending" && (
          <div className="rise-in flex flex-col gap-3">
            <div
              className={`rounded-[20px] p-4 flex items-start gap-3 border ${
                phase === "confirmed"
                  ? "bg-turn-fill border-turn/30 text-turn-ink"
                  : "bg-run-fill border-run/30 text-run-ink"
              }`}
            >
              <span
                className={`w-10 h-10 rounded-full text-white inline-flex items-center justify-center shrink-0 ${
                  phase === "confirmed" ? "bg-turn" : "bg-run"
                }`}
              >
                {phase === "confirmed" ? <CheckIcon className="w-5 h-5" /> : <TubewellOnIcon className="w-5 h-5" />}
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <p className={`font-bold ${ty(locale, "heading")}`}>
                  {phase === "confirmed" ? t.alert.confirmedTitle : t.alert.overrideTitle}
                </p>
                <p className={ty(locale, "small")}>
                  {phase === "confirmed" ? (
                    <Tpl
                      text={t.alert.confirmedBody}
                      values={{ pkr, litres: rec.saving.litres }}
                      valueClassName="font-bold"
                    />
                  ) : (
                    t.alert.overrideBody
                  )}
                </p>
              </div>
            </div>

            <Link
              href={`/${langQuery}`}
              className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold inline-flex items-center justify-center active:scale-[0.98] transition-transform ${ty(locale, "body")}`}
            >
              {t.alert.backToToday}
            </Link>
            <button
              type="button"
              onClick={undo}
              className={`self-center min-h-11 px-4 text-ink-muted underline underline-offset-4 cursor-pointer ${ty(locale, "caption")}`}
            >
              {t.alert.undo}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
