"use client";

import React from "react";
import { useI18n } from "./LanguageProvider";

/** The persistent اردو | EN rocker. Always laid out LTR so it never flips. */
export function LangSwitch() {
  const { locale, t, setLocale } = useI18n();

  return (
    <div
      dir="ltr"
      role="group"
      aria-label={t.header.langSwitchLabel}
      className="apple-soft rounded-full p-1 inline-flex items-center gap-1 shrink-0"
    >
      <button
        type="button"
        lang="ur"
        onClick={() => setLocale("ur")}
        aria-pressed={locale === "ur"}
        className={`min-h-10 px-3 py-1 rounded-full font-urdu text-[14px] leading-[1.6] transition-all duration-150 cursor-pointer ${
          locale === "ur" ? "tactile-keycap font-bold text-ink" : "text-ink-muted hover:text-ink"
        }`}
      >
        {t.header.langUrdu}
      </button>
      <button
        type="button"
        lang="en"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`min-h-10 px-3 py-1 rounded-full font-sans text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
          locale === "en" ? "tactile-keycap text-ink" : "text-ink-muted hover:text-ink"
        }`}
      >
        {t.header.langEn}
      </button>
    </div>
  );
}
