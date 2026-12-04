"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n";
import { API_URL } from "@/lib/api";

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
/**
 * A device voice that really speaks this language, or null.
 * Windows laptops usually have no Urdu voice; reading Urdu text with an
 * English voice sounds like nonsense, so callers must not fall back to one.
 */
export function pickVoice(locale: Locale): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const want = locale === "ur" ? "ur" : "en";
  return window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(want)) ?? null;
}

/** Backend voice clips already fetched this session, by "locale|text". */
const spokenCache = new Map<string, string>();

/**
 * Asks the backend to read `text` with the same Google voice as the alert.
 * Used when the device has no voice for the language (Windows has no Urdu).
 */
async function fetchSpokenUrl(text: string, locale: Locale): Promise<string | null> {
  if (!API_URL || !text.trim()) return null;
  const key = `${locale}|${text}`;
  const hit = spokenCache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch(`${API_URL}/speak`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 600), language: locale }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { audio_url?: string | null; audio_source?: string };
    // A silent placeholder (test mode) is no better than saying "no voice".
    if (!data.audio_url || data.audio_source?.startsWith("placeholder")) return null;
    spokenCache.set(key, data.audio_url);
    return data.audio_url;
  } catch {
    return null;
  }
}

/** Only one voice plays at a time across the whole app. */
const PLAY_EVENT = "nehri-voice-play";
let nextPlayerId = 1;

export function useVoicePlayback({ speechText, audioUrl, locale, onPlayingChange }: Options) {
  const [playerId] = useState(() => nextPlayerId++);
  const [playing, setPlayingState] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationSec, setDurationSec] = useState(() => estimateSeconds(speechText));
  /** True for a few seconds after "play" when no Urdu voice exists and no MP3 was sent. */
  const [unavailable, setUnavailable] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const onChangeRef = useRef(onPlayingChange);
  /** Set while a backend clip is being fetched; cleared by stop(). */
  const pendingRef = useRef<symbol | null>(null);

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
    pendingRef.current = null;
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

  /** Plays an audio file (backend MP3/WAV) with progress tracking. */
  const playUrl = useCallback(
    (url: string) => {
      const audio = new Audio(url);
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
    },
    [finish, setPlaying],
  );

  const play = useCallback(() => {
    stop();
    setProgress(0);
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: playerId }));

    if (audioUrl && typeof Audio !== "undefined") {
      playUrl(audioUrl);
      return;
    }

    // No device voice for this language (Windows has no Urdu): ask the backend
    // to read it with the Google voice; say "no voice" only if that fails too.
    const deviceVoice = pickVoice(locale);
    if (!deviceVoice && locale === "ur") {
      const token = Symbol("speak");
      pendingRef.current = token;
      setPlaying(true);
      void fetchSpokenUrl(speechText, locale).then((url) => {
        if (pendingRef.current !== token) return; // stopped or replaced meanwhile
        pendingRef.current = null;
        if (url) {
          playUrl(url);
          return;
        }
        setPlaying(false);
        setUnavailable(true);
        timerRef.current = window.setTimeout(() => setUnavailable(false), 3500);
      });
      return;
    }

    const seconds = estimateSeconds(speechText);
    setDurationSec(seconds);
    setPlaying(true);
    runClock(seconds);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(speechText);
      if (deviceVoice) utterance.voice = deviceVoice;
      utterance.lang = deviceVoice?.lang ?? (locale === "ur" ? "ur-PK" : "en-US");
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
  }, [audioUrl, finish, locale, playUrl, playerId, runClock, setPlaying, speechText, stop]);

  // When another player starts, this one goes quiet (without cancelling the
  // shared speech engine, which now belongs to the other player).
  useEffect(() => {
    const onOtherPlay = (e: Event) => {
      if ((e as CustomEvent<number>).detail === playerId) return;
      clearTimers();
      pendingRef.current = null;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlaying(false);
    };
    window.addEventListener(PLAY_EVENT, onOtherPlay);
    return () => window.removeEventListener(PLAY_EVENT, onOtherPlay);
  }, [clearTimers, playerId, setPlaying]);

  const toggle = useCallback(() => {
    if (playing) {
      stop();
      setPlaying(false);
    } else {
      play();
    }
  }, [play, playing, setPlaying, stop]);

  return { playing, progress, durationSec, unavailable, play, stop, toggle };
}

function estimateSeconds(text: string): number {
  return Math.max(4, Math.round(text.length / 13));
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
