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
    <bdi dir="ltr" className={`font-sans tabular-nums inline-block ${className}`.trim()}>
      {children}
    </bdi>
  );
}

const LTR_TOKEN_REGEX = /(\d+(?:[.,:]\d+)*(?:\s*(?:mm|L|AM|PM|Rs|%))?|[A-Za-z]+(?:\s+[A-Za-z]+)*)/g;

export function BdiText({ text, className = "" }: { text: string; className?: string }) {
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
