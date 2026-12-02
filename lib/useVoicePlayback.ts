"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n";

interface Options {
  speechText: string;
  audioUrl?: string | null;
  locale: Locale;
  onPlayingChange?: (playing: boolean) => void;
}

/**
 * One playback engine for every "listen" control in the app.
 * - Prefers the backend's generated Urdu MP3 (`audioUrl`).
 * - Falls back to browser speech synthesis.
 * - Falls back again to a silent timed playback so the UI still animates
 *   on phones with no Urdu voice installed.
 * Exposes `progress` (0..1) so waveforms can follow along.
 */
export function useVoicePlayback({ speechText, audioUrl, locale, onPlayingChange }: Options) {
  const [playing, setPlayingState] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationSec, setDurationSec] = useState(() => estimateSeconds(speechText));

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const onChangeRef = useRef(onPlayingChange);

  useEffect(() => {
    onChangeRef.current = onPlayingChange;
  }, [onPlayingChange]);

  const setPlaying = useCallback((value: boolean) => {
    setPlayingState(value);
    onChangeRef.current?.(value);
  }, []);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [clearTimers]);

  useEffect(() => stop, [stop]);

  /** Drives `progress` from wall-clock time when there is no audio element. */
  const runClock = useCallback(
    (seconds: number) => {
      startRef.current = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - startRef.current) / (seconds * 1000));
        setProgress(p);
        if (p < 1) rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [],
  );

  const finish = useCallback(() => {
    clearTimers();
    setProgress(1);
    setPlaying(false);
  }, [clearTimers, setPlaying]);

  const play = useCallback(() => {
    stop();
    setProgress(0);

    if (audioUrl && typeof Audio !== "undefined") {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration)) setDurationSec(Math.round(audio.duration));
      };
      audio.ontimeupdate = () => {
        if (audio.duration) setProgress(audio.currentTime / audio.duration);
      };
      audio.onended = finish;
      audio.onerror = () => setPlaying(false);
      setPlaying(true);
      audio.play().catch(() => setPlaying(false));
      return;
    }

    const seconds = estimateSeconds(speechText);
    setDurationSec(seconds);
    setPlaying(true);
    runClock(seconds);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.lang = locale === "ur" ? "ur-PK" : "en-US";
      utterance.rate = 0.92;
      // A phone without an Urdu voice "ends" instantly. If that happens,
      // keep the visual playback running for the estimated length.
      const settle = () => {
        const elapsed = (performance.now() - startRef.current) / 1000;
        if (elapsed < seconds * 0.3) {
          timerRef.current = window.setTimeout(finish, (seconds - elapsed) * 1000);
        } else {
          finish();
        }
      };
      utterance.onend = settle;
      utterance.onerror = settle;
      synth.speak(utterance);
      // No installed voice => onend never fires. Finish on the clock instead.
      if (synth.getVoices().length > 0) return;
    }
    timerRef.current = window.setTimeout(finish, seconds * 1000);
  }, [audioUrl, finish, locale, runClock, setPlaying, speechText, stop]);

  const toggle = useCallback(() => {
    if (playing) {
      stop();
      setPlaying(false);
    } else {
      play();
    }
  }, [play, playing, setPlaying, stop]);

  return { playing, progress, durationSec, play, stop, toggle };
}

function estimateSeconds(text: string): number {
  return Math.max(4, Math.round(text.length / 13));
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
