"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CanalGateIcon, CoinIcon, HomeIcon, MicIcon, WheatIcon } from "./Icons";
import { useI18n } from "./LanguageProvider";

export function BottomNav() {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [micActive, setMicActive] = useState(false);

  const langQuery = locale === "en" ? "?lang=en" : "";

  const handleMicPress = () => {
    setMicActive(true);
    window.setTimeout(() => setMicActive(false), 2200);
  };

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none"
    >
      <div className="w-full max-w-[375px] px-3 pb-3 pt-1 pointer-events-auto relative">
        {micActive && (
          <div
            role="status"
            className={`mb-2 mx-auto w-fit rounded-full bg-ink text-white px-4 py-1.5 shadow-lg ${
              locale === "ur"
                ? "font-urdu text-[13px] leading-[1.9]"
                : "font-sans text-[13px]"
            }`}
          >
            {t.nav.voiceListening}
          </div>
        )}

        <div className="apple-card rounded-[24px] px-2 py-1.5 grid grid-cols-5 items-end">
          {/* 1. Today (آج) */}
          <Link
            href={`/${langQuery}`}
            className={`min-h-14 flex flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 transition-colors ${
              pathname === "/" ? "text-water font-bold" : "text-ink-muted hover:text-ink"
            }`}
          >
            <HomeIcon className="w-5 h-5" />
            <span
              className={
                locale === "ur"
                  ? "font-urdu text-[12px] leading-[1.8]"
                  : "font-sans text-[11px] font-medium"
              }
            >
              {t.nav.today}
            </span>
          </Link>

          {/* 2. My Turn (میری واری) */}
          <Link
            href={`/${langQuery}#turn`}
            className="min-h-14 flex flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 text-ink-muted hover:text-ink transition-colors"
          >
            <CanalGateIcon className="w-5 h-5" />
            <span
              className={
                locale === "ur"
                  ? "font-urdu text-[12px] leading-[1.8]"
                  : "font-sans text-[11px] font-medium"
              }
            >
              {t.nav.myTurn}
            </span>
          </Link>

          {/* 3. Raised Center Speak Mic Button (بولیں) */}
          <div className="flex flex-col items-center justify-end -mt-6">
            <button
              type="button"
              onClick={handleMicPress}
              aria-label={t.nav.speak}
              className={`w-14 h-14 rounded-full tactile-circle text-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                micActive ? "btn-pulse" : ""
              }`}
            >
              <MicIcon className="w-6 h-6" />
            </button>
            <span
              className={`mt-0.5 font-bold text-water ${
                locale === "ur"
                  ? "font-urdu text-[12px] leading-[1.8]"
                  : "font-sans text-[11px]"
              }`}
            >
              {t.nav.speak}
            </span>
          </div>

          {/* 4. My Fields (میرے کھیت) */}
          <Link
            href={`/${langQuery}#fields`}
            className="min-h-14 flex flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 text-ink-muted hover:text-ink transition-colors"
          >
            <WheatIcon className="w-5 h-5" />
            <span
              className={
                locale === "ur"
                  ? "font-urdu text-[12px] leading-[1.8]"
                  : "font-sans text-[11px] font-medium"
              }
            >
              {t.nav.myFields}
            </span>
          </Link>

          {/* 5. Savings (بچت) */}
          <Link
            href={`/${langQuery}#verdict`}
            className="min-h-14 flex flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 text-ink-muted hover:text-ink transition-colors"
          >
            <CoinIcon className="w-5 h-5" />
            <span
              className={
                locale === "ur"
                  ? "font-urdu text-[12px] leading-[1.8]"
                  : "font-sans text-[11px] font-medium"
              }
            >
              {t.nav.savings}
            </span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
