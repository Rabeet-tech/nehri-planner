"use client";

import React from "react";
import Link from "next/link";
import { ty } from "@/lib/type";
import { BackIcon } from "./Icons";
import { LangSwitch } from "./LangSwitch";
import { useI18n } from "./LanguageProvider";

/** Slim bar for inner screens: back (mirrors in RTL) + language switch. */
export function TopBar({ backHref = "/", backLabel }: { backHref?: string; backLabel?: string }) {
  const { locale, t } = useI18n();
  const sep = backHref.includes("?") ? "&" : "?";
  const href = locale === "en" ? `${backHref}${sep}lang=en` : backHref;

  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        href={href}
        className="min-h-11 ps-2 pe-3.5 rounded-full tactile-keycap text-ink inline-flex items-center gap-1 active:scale-95 transition-transform"
      >
        <BackIcon className="w-5 h-5" />
        <span className={ty(locale, "caption")}>{backLabel ?? t.nav.today}</span>
      </Link>
      <LangSwitch />
    </div>
  );
}
