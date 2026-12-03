"use client";

import React from "react";
import { formatClock, useVoicePlayback } from "@/lib/useVoicePlayback";
import { ty } from "@/lib/type";
import { useI18n } from "./LanguageProvider";

const BAR_HEIGHTS = [
  10, 16, 24, 14, 30, 22, 36, 18, 28, 40, 26, 34, 20, 38, 24, 30, 16, 28, 36, 22, 14, 26, 18, 12,
];

interface VoiceNotePlayerProps {
  speechText: string;
  audioUrl?: string | null;
}

/**
 * A WhatsApp-style voice note: the format farmers already know.
 * Media controls stay left-to-right in both languages (they are not text).
 */
export function VoiceNotePlayer({ speechText, audioUrl }: VoiceNotePlayerProps) {
  const { locale, t } = useI18n();
  const { playing, progress, durationSec, unavailable, toggle } = useVoicePlayback({
    speechText,
    audioUrl,
    locale,
  });

  const shownSeconds = playing ? progress * durationSec : durationSec;
  const activeBars = Math.round(progress * BAR_HEIGHTS.length);
  const notStarted = !playing && progress === 0;

  return (
    <div className="w-full flex flex-col gap-1.5">
      <div
        dir="ltr"
        className="w-full rounded-[18px] apple-soft px-3 py-2.5 flex items-center gap-3"
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t.verdict.listening : t.verdict.replay}
          aria-pressed={playing}
          className={`w-12 h-12 rounded-full tactile-circle text-white inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer ${
            notStarted ? "btn-pulse" : ""
          }`}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1.2" />
              <rect x="14" y="5" width="4" height="14" rx="1.2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5 translate-x-px" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          )}
        </button>

        <div className="flex-1 flex items-center justify-between h-10 min-w-0" aria-hidden="true">
          {BAR_HEIGHTS.map((h, i) => {
            const played = i < activeBars;
            const atHead = playing && i === activeBars;
            return (
              <span
                key={i}
                className={`w-[3px] rounded-full transition-colors duration-150 ${
                  played ? "bg-water" : "bg-water/25"
                } ${atHead ? "wave-bar bg-water" : ""}`}
                style={{ height: `${h}px` }}
              />
            );
          })}
        </div>

        <span className="font-sans text-[13px] font-semibold tabular-nums text-ink-muted shrink-0 w-9 text-end">
          {formatClock(shownSeconds)}
        </span>
      </div>

      <span
        role="status"
        className={`text-center ${unavailable ? "text-alert font-bold" : "text-ink-muted"} ${ty(locale, "micro")}`}
      >
        {unavailable ? t.verdict.noUrduVoice : notStarted ? t.alert.tapToListen : t.alert.voiceNoteLabel}
      </span>
    </div>
  );
}
