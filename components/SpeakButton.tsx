"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const setPlaying = useCallback(
    (playing: boolean) => {
      setIsPlaying(playing);
      onPlayingChange?.(playing);
    },
    [onPlayingChange],
  );

  const stopAll = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => stopAll, [stopAll]);

  const handleSpeak = () => {
    if (isPlaying) {
      stopAll();
      setPlaying(false);
      return;
    }
    stopAll();

    if (audioUrl && typeof Audio !== "undefined") {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onended = () => setPlaying(false);
      audio.onerror = () => setPlaying(false);
      setPlaying(true);
      audio.play().catch(() => setPlaying(false));
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.lang = locale === "ur" ? "ur-PK" : "en-US";
      utterance.rate = 0.92;
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      setPlaying(true);
      synth.speak(utterance);

      // Some phones (and headless browsers) have no voice installed and never
      // fire onend. Only then do we fall back to a timed visual playback.
      if (synth.getVoices().length === 0) {
        timerRef.current = window.setTimeout(() => setPlaying(false), 4000);
      }
      return;
    }

    setPlaying(true);
    timerRef.current = globalThis.setTimeout(() => setPlaying(false), 4000) as unknown as number;
  };

  const label = isPlaying ? t.verdict.listening : (labelOverride ?? t.verdict.listen);

  const surfaceClass =
    variant === "primary"
      ? "bg-skip text-white tactile-skip-btn"
      : variant === "water"
        ? "text-white tactile-primary"
        : "tactile-keycap text-ink";

  return (
    <button
      type="button"
      onClick={handleSpeak}
      aria-pressed={isPlaying}
      className={`min-h-14 px-4 rounded-[18px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer ${surfaceClass} ${
        locale === "ur" ? "font-urdu text-[17px] leading-[2.0]" : "font-sans text-[16px]"
      } ${className}`.trim()}
    >
      {/* Speaker icon is a "play" glyph: never mirrored in RTL */}
      <span dir="ltr" className="inline-flex shrink-0">
        <SpeakerIcon className={`w-6 h-6 ${isPlaying ? "animate-pulse" : ""}`} />
      </span>
      <span>{label}</span>
    </button>
  );
}
