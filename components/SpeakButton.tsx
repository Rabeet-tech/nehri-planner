"use client";

import React from "react";
import { useVoicePlayback } from "@/lib/useVoicePlayback";
import { SpeakerIcon } from "./Icons";
import { useI18n } from "./LanguageProvider";

interface SpeakButtonProps {
  speechText: string;
  audioUrl?: string | null;
  variant?: "primary" | "keycap" | "water";
  labelOverride?: string;
  className?: string;
  /** Lets a parent (e.g. a waveform) animate in sync with playback. */
  onPlayingChange?: (playing: boolean) => void;
}

/**
 * Plays the backend's Urdu voice note when `audioUrl` is available,
 * otherwise falls back to the browser's speech synthesis.
 * Tapping again always stops playback.
 */
export function SpeakButton({
  speechText,
  audioUrl,
  variant = "primary",
  labelOverride,
  className = "",
  onPlayingChange,
}: SpeakButtonProps) {
  const { locale, t } = useI18n();
  const { playing, toggle } = useVoicePlayback({ speechText, audioUrl, locale, onPlayingChange });

  const label = playing ? t.verdict.listening : (labelOverride ?? t.verdict.listen);

  const surfaceClass =
    variant === "primary"
      ? "bg-skip text-white tactile-skip-btn"
      : variant === "water"
        ? "text-white tactile-primary"
        : "tactile-keycap text-ink";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      className={`min-h-14 px-4 rounded-[18px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer ${surfaceClass} ${
        locale === "ur" ? "font-urdu text-[17px] leading-[2.0]" : "font-sans text-[16px]"
      } ${className}`.trim()}
    >
      {/* Speaker icon is a "play" glyph: never mirrored in RTL */}
      <span dir="ltr" className="inline-flex shrink-0">
        <SpeakerIcon className={`w-6 h-6 ${playing ? "animate-pulse" : ""}`} />
      </span>
      <span>{label}</span>
    </button>
  );
}
