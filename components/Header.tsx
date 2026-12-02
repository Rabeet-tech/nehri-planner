"use client";

import React from "react";
import { Bdi, useI18n } from "./LanguageProvider";

interface HeaderProps {
  title?: string;
  acres?: number;
}

export function Header({ title, acres = 12 }: HeaderProps) {
  const { locale, t, setLocale } = useI18n();

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex flex-col min-w-0">
        <h1
          className={`font-bold text-ink ${
            locale === "ur"
              ? "font-urdu text-[22px] leading-[2.05]"
              : "font-sans text-[22px] leading-[1.3]"
          }`}
        >
          {title ?? t.header.todayTitle}
        </h1>
        <p
          className={`text-ink-muted ${
            locale === "ur"
              ? "font-urdu text-[14px] leading-[2.0]"
              : "font-sans text-[14px] leading-[1.4]"
          }`}
        >
          {t.header.farmerContext} ·{" "}
          <span className="whitespace-nowrap">
            <Bdi>{acres}</Bdi> {t.header.acresSuffix}
          </span>
        </p>
      </div>

      {/* Persistent اردو | EN toggle */}
      <div
        dir="ltr"
        role="group"
        aria-label={t.header.langSwitchLabel}
        className="apple-soft rounded-full p-1 inline-flex items-center gap-1 shrink-0"
      >
        <button
          type="button"
          onClick={() => setLocale("ur")}
          aria-pressed={locale === "ur"}
          className={`min-h-10 px-3 py-1 rounded-full font-urdu text-[14px] leading-[1.6] transition-all duration-150 cursor-pointer ${
            locale === "ur"
              ? "tactile-keycap font-bold text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {t.header.langUrdu}
        </button>
        <button
          type="button"
          onClick={() => setLocale("en")}
          aria-pressed={locale === "en"}
          className={`min-h-10 px-3 py-1 rounded-full font-sans text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
            locale === "en"
              ? "tactile-keycap text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {t.header.langEn}
        </button>
      </div>
    </header>
  );
}
