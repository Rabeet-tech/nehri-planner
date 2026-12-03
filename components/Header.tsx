"use client";

import React from "react";
import Link from "next/link";
import { BellIcon } from "./Icons";
import { LangSwitch } from "./LangSwitch";
import { useFarm } from "@/lib/useFarm";
import { localizeDistrict } from "@/i18n";
import { Bdi, useI18n } from "./LanguageProvider";

interface HeaderProps {
  title?: string;
  acres?: number;
}

export function Header({ title, acres = 12 }: HeaderProps) {
  const { locale, t } = useI18n();
  const farm = useFarm();
  // The name is bidi-isolated: an Urdu name inside English text must not swap places with the district.
  const context = farm ? (
    <>
      <bdi>{farm.name}</bdi> · {localizeDistrict(farm.district, locale)}
    </>
  ) : (
    t.header.farmerContext
  );
  const shownAcres = farm ? farm.acres : acres;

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
          {context} ·{" "}
          <span className="whitespace-nowrap">
            <Bdi>{shownAcres}</Bdi> {t.header.acresSuffix}
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href={`/alert${locale === "en" ? "?lang=en" : ""}`}
          aria-label={t.alert.openAlert}
          title={t.alert.openAlert}
          className="relative w-11 h-11 rounded-full tactile-keycap text-ink inline-flex items-center justify-center active:scale-95 transition-transform"
        >
          <BellIcon className="w-5 h-5" />
          <span className="absolute top-2 end-2.5 w-2 h-2 rounded-full bg-alert ring-2 ring-white" />
        </Link>
        <LangSwitch />
      </div>
    </header>
  );
}
