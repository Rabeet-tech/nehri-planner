"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { dictionaries, type Dictionary, type Locale } from "@/i18n";

interface LanguageContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Dictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const urlLang = searchParams.get("lang");
  const locale: Locale = urlLang === "en" ? "en" : "ur";
  const dir: "rtl" | "ltr" = locale === "ur" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = useCallback(
    (next: Locale) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("lang", next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "ur" ? "en" : "ur");
  }, [locale, setLocale]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir,
      t: dictionaries[locale],
      setLocale,
      toggleLocale,
    }),
    [locale, dir, setLocale, toggleLocale],
  );

  return (
    <LanguageContext.Provider value={value}>
      <div lang={locale} dir={dir} className={locale === "ur" ? "font-urdu" : "font-sans"}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useI18n must be used inside LanguageProvider");
  }
  return ctx;
}

export function Bdi({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <bdi dir="ltr" className={`font-sans tabular-nums ${className}`.trim()}>
      {children}
    </bdi>
  );
}

// Numbers, times, percentages and units that must never flip inside Urdu text.
const LTR_TOKEN_REGEX =
  /(\d+(?:[.,:]\d+)*(?:\s*(?:mm|L|AM|PM|%|°))?|Rs\s*\d+(?:[.,]\d+)*|[A-Za-z]+(?:\s+[A-Za-z]+)*)/g;

/**
 * Renders free text safely in both directions.
 * - Urdu: isolates numbers/Latin tokens in <bdi> so "2:30" or "18 mm" never jump sides.
 * - English: plain text (isolating every word would break natural line-wrapping).
 */
export function BdiText({ text, className = "" }: { text: string; className?: string }) {
  const { locale } = useI18n();
  if (locale === "en") {
    return <span className={className}>{text}</span>;
  }
  const parts = text.split(LTR_TOKEN_REGEX);
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (!part) return null;
        const isLtr = /^[\dA-Za-z]/.test(part);
        return isLtr ? (
          <Bdi key={index} className="font-semibold">
            {part}
          </Bdi>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        );
      })}
    </span>
  );
}

/**
 * Fills a translated template like "{pkr} روپے کی بچت" with values,
 * wrapping every value in <bdi> so word order stays correct in RTL.
 * Word order lives in the dictionary, not in component code.
 */
export function Tpl({
  text,
  values,
  valueClassName = "",
  plainKeys = [],
}: {
  text: string;
  values: Record<string, React.ReactNode>;
  valueClassName?: string;
  /** Keys whose values are already in the page language (e.g. a crop name): not isolated. */
  plainKeys?: string[];
}) {
  const parts = text.split(/(\{\w+\})/g);
  return (
    <>
      {parts.map((part, index) => {
        const match = part.match(/^\{(\w+)\}$/);
        if (match && match[1] in values) {
          if (plainKeys.includes(match[1])) {
            return <React.Fragment key={index}>{values[match[1]]}</React.Fragment>;
          }
          return (
            <Bdi key={index} className={valueClassName}>
              {values[match[1]]}
            </Bdi>
          );
        }
        return part ? <React.Fragment key={index}>{part}</React.Fragment> : null;
      })}
    </>
  );
}

/** Plain-string version of Tpl, for aria-labels, speech text and share text. */
export function fillTpl(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}
