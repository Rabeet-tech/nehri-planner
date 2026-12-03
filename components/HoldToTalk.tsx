"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ty } from "@/lib/type";
import { MicIcon } from "./Icons";
import { useI18n } from "./LanguageProvider";

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => RecognitionLike;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type State = "idle" | "recording" | "processing";

interface HoldToTalkProps {
  /** Called with what the farmer said (or the demo reply if no mic/recognition). */
  onResult: (text: string) => void;
  /** Used when the browser can't transcribe (no permission, no Urdu model, desktop demo). */
  fallbackText: string;
  /** "hero" = big centered button (Voice screen); "inline" = compact row (Alert screen). */
  layout?: "hero" | "inline";
  idleLabel?: string;
}

/**
 * Press-and-hold to talk, like a WhatsApp voice message.
 * Uses on-device speech recognition (ur-PK / en-US) when the phone supports it,
 * and falls back to a known demo reply so the flow always completes on stage.
 */
export function HoldToTalk({ onResult, fallbackText, layout = "inline", idleLabel }: HoldToTalkProps) {
  const { locale, t } = useI18n();
  const [state, setState] = useState<State>("idle");
  const [elapsed, setElapsed] = useState(0);

  const recRef = useRef<RecognitionLike | null>(null);
  const transcriptRef = useRef("");
  const startedAtRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const settleRef = useRef<number | null>(null);
  const stateRef = useRef<State>("idle");

  const setBoth = (next: State) => {
    stateRef.current = next;
    setState(next);
  };

  const cleanup = useCallback(() => {
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    if (settleRef.current !== null) window.clearTimeout(settleRef.current);
    tickRef.current = null;
    settleRef.current = null;
    try {
      recRef.current?.abort();
    } catch {
      /* already stopped */
    }
    recRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = () => {
    if (stateRef.current !== "idle") return;
    transcriptRef.current = "";
    startedAtRef.current = performance.now();
    setElapsed(0);
    setBoth("recording");
    navigator.vibrate?.(15);

    tickRef.current = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - startedAtRef.current) / 1000));
    }, 250);

    const Ctor = getRecognition();
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = locale === "ur" ? "ur-PK" : "en-US";
      rec.interimResults = false;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) text += `${event.results[i][0].transcript} `;
        transcriptRef.current = text.trim();
      };
      rec.onerror = () => {
        recRef.current = null;
      };
      rec.start();
      recRef.current = rec;
    } catch {
      recRef.current = null;
    }
  };

  const finish = useCallback(() => {
    cleanup();
    const text = transcriptRef.current || fallbackText;
    setBoth("idle");
    onResult(text);
  }, [cleanup, fallbackText, onResult]);

  const stop = () => {
    if (stateRef.current !== "recording") return;
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = null;
    setBoth("processing");
    navigator.vibrate?.(10);

    const rec = recRef.current;
    if (rec) {
      rec.onend = () => finish();
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
      // Recognition can take a moment to deliver the final result.
      settleRef.current = window.setTimeout(finish, 1800);
    } else {
      settleRef.current = window.setTimeout(finish, 700);
    }
  };

  const recording = state === "recording";
  const processing = state === "processing";

  const label = recording ? t.alert.recording : processing ? t.alert.processing : (idleLabel ?? t.alert.holdToReply);

  const button = (
    <button
      type="button"
      aria-label={label}
      aria-pressed={recording}
      disabled={processing}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          stop();
        }
      }}
      className={`rounded-full text-white inline-flex items-center justify-center shrink-0 select-none touch-none cursor-pointer transition-transform duration-150 ${
        layout === "hero" ? "w-24 h-24" : "w-14 h-14"
      } ${recording ? "tactile-record record-ripple scale-110" : "tactile-circle"} ${
        processing ? "opacity-70" : ""
      }`}
    >
      <MicIcon className={layout === "hero" ? "w-10 h-10" : "w-6 h-6"} />
    </button>
  );

  const timer = (
    <span
      dir="ltr"
      className={`font-sans tabular-nums text-[13px] font-semibold ${recording ? "text-alert" : "text-ink-muted"}`}
    >
      0:{String(elapsed).padStart(2, "0")}
    </span>
  );

  if (layout === "hero") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 flex items-center gap-1" aria-hidden="true">
          {recording &&
            [10, 18, 26, 14, 30, 20, 12, 24, 16, 28, 12].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-alert wave-bar"
                style={{ height: `${h}px`, animationDelay: `${i * 0.08}s` }}
              />
            ))}
        </div>
        {button}
        <div className="flex flex-col items-center gap-0.5 min-h-[3.5rem]">
          <span
            role="status"
            aria-live="polite"
            className={`text-center ${recording ? "text-alert font-bold" : "text-ink-muted"} ${ty(locale, "small")}`}
          >
            {label}
          </span>
          {(recording || processing) && timer}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-[18px] apple-soft p-2 pe-4">
      {button}
      <span
        role="status"
        aria-live="polite"
        className={`flex-1 min-w-0 ${recording ? "text-alert font-bold" : "text-ink-muted"} ${ty(locale, "caption")}`}
      >
        {label}
      </span>
      {(recording || processing) && timer}
    </div>
  );
}
