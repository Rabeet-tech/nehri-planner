"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon, FuelIcon, MicIcon } from "@/components/Icons";
import { LangSwitch } from "@/components/LangSwitch";
import { useI18n } from "@/components/LanguageProvider";
import { setDemoMode } from "@/lib/farmProfile";
import { ty } from "@/lib/type";

/**
 * First screen for a new visitor: what the app does, then either set up
 * your own farm or look at the sample farm first.
 */
export default function WelcomePage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const w = t.welcome;
  const q = locale === "en" ? "?lang=en" : "";

  const points = [
    { icon: BellIcon, text: w.point1 },
    { icon: FuelIcon, text: w.point2 },
    { icon: MicIcon, text: w.point3 },
  ];

  return (
    <div className="min-h-[100dvh] w-full max-w-[375px] mx-auto px-5 pt-4 pb-6 flex flex-col">
      <div className="flex justify-end">
        <LangSwitch />
      </div>

      <main className="flex-1 flex flex-col items-center text-center gap-5 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={88} height={88} className="rounded-[24px] shadow-lg rise-in" />
        <div className="flex flex-col gap-1">
          <span className={`text-water font-bold ${ty(locale, "heading")}`}>{w.appName}</span>
          <h1 className={`font-bold text-ink ${ty(locale, "display")}`}>{w.title}</h1>
          <p className={`text-ink-muted text-balance ${ty(locale, "body")}`}>{w.body}</p>
        </div>

        <ul className="w-full flex flex-col gap-2.5 text-start">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="apple-card rounded-[18px] p-3.5 flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-water-fill text-water icon-well inline-flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <span className={`text-ink ${ty(locale, "small")}`}>{text}</span>
            </li>
          ))}
        </ul>
      </main>

      <div className="flex flex-col gap-2.5 pt-6">
        <Link
          href={`/onboarding${q}`}
          onClick={() => setDemoMode(false)}
          className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold inline-flex items-center justify-center active:scale-[0.98] transition-transform ${ty(locale, "body")}`}
        >
          {w.start}
        </Link>
        <span className={`text-center text-ink-muted ${ty(locale, "micro")}`}>{w.startNote}</span>
        <button
          type="button"
          onClick={() => {
            setDemoMode(true);
            router.push(`/${q}`);
          }}
          className={`w-full min-h-12 rounded-[18px] tactile-keycap text-ink font-bold cursor-pointer active:scale-[0.98] transition-transform ${ty(locale, "small")}`}
        >
          {w.demo}
        </button>
      </div>
    </div>
  );
}
