"use client";

import React, { useEffect } from "react";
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
  size?: "md" | "sm";
  /** Start speaking as soon as the button appears (after a user gesture). */
  autoPlay?: boolean;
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
  size = "md",
  autoPlay = false,
}: SpeakButtonProps) {
  const { locale, t } = useI18n();
  const { playing, unavailable, toggle, play } = useVoicePlayback({
    speechText,
    audioUrl,
    locale,
    onPlayingChange,
  });

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.requestAnimationFrame(play);
    return () => window.cancelAnimationFrame(id);
    // Only on mount: a new answer gets a new button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = unavailable
    ? t.verdict.noUrduVoice
    : playing
      ? t.verdict.listening
      : (labelOverride ?? t.verdict.listen);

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
      className={`${size === "sm" ? "min-h-11 px-3 rounded-[14px]" : "min-h-14 px-4 rounded-[18px]"} font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer ${surfaceClass} ${
        locale === "ur"
          ? size === "sm" ? "font-urdu text-[14px] leading-[1.9]" : "font-urdu text-[17px] leading-[2.0]"
          : size === "sm" ? "font-sans text-[14px]" : "font-sans text-[16px]"
      } ${className}`.trim()}
    >
      {/* Speaker icon is a "play" glyph: never mirrored in RTL */}
      <span dir="ltr" className="inline-flex shrink-0">
        {playing ? (
          <svg viewBox="0 0 24 24" className={size === "sm" ? "w-5 h-5" : "w-6 h-6"} fill="currentColor" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        ) : (
          <SpeakerIcon className={size === "sm" ? "w-5 h-5" : "w-6 h-6"} />
        )}
      </span>
      <span className={unavailable ? "text-[0.8em] leading-tight" : "whitespace-nowrap"}>{label}</span>
    </button>
  );
}
