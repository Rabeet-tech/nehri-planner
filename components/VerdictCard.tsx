"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { IrrigationRecommendation, VerdictAction } from "@/i18n";
import { BdiText, Tpl, useI18n } from "./LanguageProvider";
import {
  AlertTriangleIcon,
  CanalGateIcon,
  CheckIcon,
  ChevronIcon,
  CoinIcon,
  TubewellOffIcon,
  TubewellOnIcon,
} from "./Icons";
import { SpeakButton } from "./SpeakButton";
import { addLedgerEntry, removeLedgerEntry } from "@/lib/ledger";
import { PUMP } from "@/lib/pump";

interface VerdictCardProps {
  recommendation: IrrigationRecommendation;
  onAcknowledge?: () => void;
}

const VERDICT_STYLES: Record<
  VerdictAction,
  {
    container: string;
    iconWell: string;
    textAccent: string;
    shadow: string;
  }
> = {
  skip: {
    container: "bg-skip-fill border-2 border-skip text-skip",
    iconWell: "bg-skip text-white",
    textAccent: "text-skip",
    shadow: "verdict-shadow-skip",
  },
  run: {
    container: "bg-run-fill border-2 border-run text-run",
    iconWell: "bg-run text-white",
    textAccent: "text-run",
    shadow: "verdict-shadow-run",
  },
  turn: {
    container: "bg-turn-fill border-2 border-turn text-turn",
    iconWell: "bg-turn text-white",
    textAccent: "text-turn",
    shadow: "verdict-shadow-turn",
  },
  alert: {
    container: "bg-alert-fill border-2 border-alert text-alert",
    iconWell: "bg-alert text-white",
    textAccent: "text-alert",
    shadow: "verdict-shadow-alert",
  },
};

function VerdictIcon({ action }: { action: VerdictAction }) {
  switch (action) {
    case "skip":
      return <TubewellOffIcon className="w-6 h-6" />;
    case "run":
      return <TubewellOnIcon className="w-6 h-6" />;
    case "turn":
      return <CanalGateIcon className="w-6 h-6" />;
    case "alert":
      return <AlertTriangleIcon className="w-6 h-6" />;
  }
}

export function VerdictCard({ recommendation, onAcknowledge }: VerdictCardProps) {
  const { locale, t } = useI18n();
  const [entryId, setEntryId] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);

  const style = VERDICT_STYLES[recommendation.action];
  const headline = t.verdict[recommendation.action].headline;
  const reason = recommendation.reason[locale];
  // Under the headline: the agents' "why" (rain in mm…); the saving has its own chip below.
  const why = recommendation.why?.[locale] ?? reason;
  const hasSaving = recommendation.saving.pkr > 0;
  const formattedPkr = recommendation.saving.pkr.toLocaleString("en-US");

  // OK means "I'll follow it": a skip goes into the savings ledger (tap again to undo).
  const handleOk = () => {
    if (acknowledged) {
      if (entryId) removeLedgerEntry(entryId);
      setEntryId(null);
      setAcknowledged(false);
      return;
    }
    if ((recommendation.action === "skip" || recommendation.action === "turn") && hasSaving) {
      const entry = addLedgerEntry({
        decision: "followed",
        pkr: recommendation.saving.pkr,
        litres: recommendation.saving.litres,
        hours: PUMP.typicalRunHours,
      });
      setEntryId(entry.id);
    }
    setAcknowledged(true);
    onAcknowledge?.();
  };

  return (
    <section
      className={`rounded-[20px] p-5 flex flex-col gap-4 ${style.container} ${style.shadow}`}
    >
      {/* Headline + Icon */}
      <div className="flex items-start gap-3">
        <span
          className={`w-12 h-12 rounded-full icon-well inline-flex items-center justify-center shrink-0 mt-1 ${style.iconWell}`}
        >
          <VerdictIcon action={recommendation.action} />
        </span>
        <h2
          className={`font-bold text-ink ${
            locale === "ur"
              ? "font-urdu text-[24px] leading-[2.05]"
              : "font-sans text-[24px] leading-[1.25]"
          }`}
        >
          {headline}
        </h2>
      </div>

      {/* Reason */}
      <p
        className={`text-ink ${
          locale === "ur"
            ? "font-urdu text-[16px] leading-[2.1]"
            : "font-sans text-[16px] leading-[1.5]"
        }`}
      >
        <BdiText text={why} />
      </p>

      {/* Savings highlight */}
      {hasSaving && (
      <div className="flex items-center gap-2 rounded-[14px] bg-white/75 px-3.5 py-2 border border-wheat/40">
        <CoinIcon className="w-5 h-5 text-wheat shrink-0" />
        <p
          className={`font-bold ${style.textAccent} ${
            locale === "ur"
              ? "font-urdu text-[16px] leading-[2.0]"
              : "font-sans text-[15px] leading-[1.4]"
          }`}
        >
          <Tpl
            text={t.verdict.savingLine}
            values={{ pkr: formattedPkr, litres: recommendation.saving.litres }}
          />
        </p>
      </div>
      )}

      {/* Primary actions: Listen + OK (min 56px touch targets) */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <SpeakButton
          speechText={`${headline}. ${reason}`}
          audioUrl={recommendation.audioUrl}
          variant="primary"
          className="w-full"
        />

        <button
          type="button"
          onClick={handleOk}
          aria-pressed={acknowledged}
          className={`min-h-14 px-4 rounded-[18px] font-bold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
            acknowledged
              ? "bg-turn text-white shadow-md"
              : "tactile-keycap text-ink hover:bg-white"
          } ${locale === "ur" ? "font-urdu text-[17px] leading-[2.0]" : "font-sans text-[16px]"}`}
        >
          {acknowledged && <CheckIcon className="w-5 h-5 shrink-0" />}
          <span>{acknowledged ? t.verdict.okConfirmed : t.verdict.ok}</span>
        </button>
      </div>

      <Link
        href={`/how-we-decided${locale === "en" ? "?lang=en" : ""}`}
        className={`self-center min-h-11 px-3 inline-flex items-center gap-1 font-bold ${style.textAccent} ${
          locale === "ur" ? "font-urdu text-[15px] leading-[2.0]" : "font-sans text-[14px]"
        }`}
      >
        {t.verdict.howDecidedLink}
        <ChevronIcon className="w-4 h-4" />
      </Link>
    </section>
  );
}
