"use client";

import React, { useEffect, useState } from "react";
import { SpeakerIcon } from "./Icons";
import { useI18n } from "./LanguageProvider";

interface SpeakButtonProps {
  speechText: string;
  audioUrl?: string | null;
  variant?: "primary" | "keycap";
  labelOverride?: string;
  className?: string;
}

export function SpeakButton({
  speechText,
  audioUrl,
  variant = "primary",
  labelOverride,
  className = "",
}: SpeakButtonProps) {
  const { locale, t } = useI18n();
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = () => {
    if (isPlaying) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      return;
    }

    if (audioUrl && typeof Audio !== "undefined") {
      const audio = new Audio(audioUrl);
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => setIsPlaying(false);
      audio.play().catch(() => setIsPlaying(false));
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.lang = locale === "ur" ? "ur-PK" : "en-US";
      utterance.rate = 0.92;
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      setIsPlaying(true);
      window.speechSynthesis.speak(utterance);

      // Fallback timer in case headless browser has no speech voices
      window.setTimeout(() => {
        setIsPlaying(false);
      }, 3200);
      return;
    }

    setIsPlaying(true);
    globalThis.setTimeout(() => setIsPlaying(false), 2500);
  };

  const label = isPlaying
    ? t.verdict.listening
    : (labelOverride ?? t.verdict.listen);

  const surfaceClass =
    variant === "primary"
      ? "bg-skip text-white tactile-skip-btn"
      : "tactile-keycap text-ink";

  return (
    <button
      type="button"
      onClick={handleSpeak}
      aria-pressed={isPlaying}
      className={`min-h-14 px-4 rounded-[18px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer ${surfaceClass} ${
        locale === "ur" ? "font-urdu text-[17px] leading-[2.0]" : "font-sans text-[16px]"
      } ${className}`.trim()}
    >
      <SpeakerIcon className={`w-6 h-6 shrink-0 ${isPlaying ? "animate-pulse" : ""}`} />
      <span>{label}</span>
    </button>
  );
}
