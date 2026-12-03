"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ty } from "@/lib/type";
import { CanalGateIcon, CoinIcon, HomeIcon, MicIcon, WheatIcon } from "./Icons";
import { useI18n } from "./LanguageProvider";

type NavKey = "today" | "myTurn" | "myFields" | "savings";

interface NavItem {
  key: NavKey;
  href: string;
  /** Pathnames on which this tab shows as active. */
  activeOn: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const SIDE_ITEMS: { start: NavItem[]; end: NavItem[] } = {
  start: [
    { key: "today", href: "/", activeOn: ["/"], icon: HomeIcon },
    { key: "myTurn", href: "/#turn", activeOn: [], icon: CanalGateIcon },
  ],
  end: [
    { key: "myFields", href: "/field", activeOn: ["/field"], icon: WheatIcon },
    { key: "savings", href: "/savings", activeOn: ["/savings"], icon: CoinIcon },
  ],
};

const VOICE_HREF = "/voice";

/**
 * Five-slot bottom bar with a raised centre mic. Order follows reading
 * direction automatically (grid + dir), so Urdu starts on the right.
 */
export function BottomNav() {
  const { locale, t } = useI18n();
  const pathname = usePathname();

  const withLang = (href: string) => {
    if (locale !== "en") return href;
    const [path, hash] = href.split("#");
    return `${path}?lang=en${hash ? `#${hash}` : ""}`;
  };

  const renderItem = (item: NavItem) => {
    const active = item.activeOn.includes(pathname);
    const Icon = item.icon;
    return (
      <Link
        key={item.key}
        href={withLang(item.href)}
        aria-current={active ? "page" : undefined}
        className={`min-h-14 flex flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 transition-colors ${
          active ? "text-water font-bold" : "text-ink-muted hover:text-ink"
        }`}
      >
        <Icon className="w-5 h-5" />
        <span className={`whitespace-nowrap ${ty(locale, "micro")}`}>{t.nav[item.key]}</span>
      </Link>
    );
  };

  const voiceActive = pathname === VOICE_HREF;

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none"
    >
      <div className="w-full max-w-[375px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 pointer-events-auto">
        <div className="apple-card rounded-[24px] px-2 py-1.5 grid grid-cols-5 items-end">
          {SIDE_ITEMS.start.map(renderItem)}

          <div className="flex flex-col items-center justify-end -mt-6">
            <Link
              href={withLang(VOICE_HREF)}
              aria-label={t.nav.speak}
              aria-current={voiceActive ? "page" : undefined}
              className={`w-14 h-14 rounded-full tactile-circle text-white flex items-center justify-center transition-transform active:scale-95 ${
                voiceActive ? "ring-4 ring-water/20" : ""
              }`}
            >
              <MicIcon className="w-6 h-6" />
            </Link>
            <span className={`mt-0.5 font-bold text-water whitespace-nowrap ${ty(locale, "micro")}`}>
              {t.nav.speak}
            </span>
          </div>

          {SIDE_ITEMS.end.map(renderItem)}
        </div>
      </div>
    </nav>
  );
}
