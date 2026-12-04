"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { BottomNav } from "@/components/BottomNav";
import {
  BoltIcon,
  CheckIcon,
  ClockIcon,
  CoinIcon,
  DropletIcon,
  FuelIcon,
  ShareIcon,
  SolarIcon,
  TubewellOnIcon,
} from "@/components/Icons";
import { fillTpl, Tpl, useI18n } from "@/components/LanguageProvider";
import { TopBar } from "@/components/TopBar";
import {
  getLedgerServerSnapshot,
  getLedgerSnapshot,
  parseLedger,
  SEASON_SEED,
  subscribeLedger,
} from "@/lib/ledger";
import { toLakh, toMillion, totalsForHours, type PumpType } from "@/lib/pump";
import { renderShareCard } from "@/lib/shareCard";
import { ty } from "@/lib/type";
import { useFarm } from "@/lib/useFarm";
import { useCountUp } from "@/lib/useCountUp";

const PUMPS: { id: PumpType; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "diesel", icon: FuelIcon },
  { id: "electric", icon: BoltIcon },
  { id: "solar", icon: SolarIcon },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/**
 * Screen 7 — Savings (بچت).
 * The season total counts up and follows the farmer's pump: rupees + diesel,
 * rupees + electricity units, or groundwater for solar. Shareable as an image.
 */
export default function SavingsPage() {
  const { locale, dir, t } = useI18n();
  const farm = useFarm();
  const [pump, setPump] = useState<PumpType>(
    farm?.pump === "electric" || farm?.pump === "solar" ? farm.pump : "diesel",
  );
  const [sharing, setSharing] = useState(false);
  const [preview, setPreview] = useState<{ url: string; text: string } | null>(null);

  const raw = useSyncExternalStore(subscribeLedger, getLedgerSnapshot, getLedgerServerSnapshot);
  // A farmer sees only their own history; the sample farm keeps its example season.
  const entries = useMemo(() => (farm ? parseLedger(raw) : [...parseLedger(raw), ...SEASON_SEED]), [raw, farm]);
  const deviceIds = useMemo(() => new Set(parseLedger(raw).map((e) => e.id)), [raw]);

  const followed = entries.filter((e) => e.decision === "followed");
  const hours = followed.reduce((sum, e) => sum + e.hours, 0);
  const totals = totalsForHours(hours, pump);

  const heroTarget = pump === "solar" ? totals.waterLitres : totals.pkr;
  const heroValue = useCountUp(heroTarget);

  const bigLitres = (n: number) =>
    fillTpl(t.savings.bigLitres, { n: locale === "ur" ? toLakh(n) : toMillion(n) });

  const heroText =
    pump === "solar" ? bigLitres(heroValue) : fillTpl(t.savings.rupees, { pkr: fmt(heroValue) });
  const heroSub =
    pump === "diesel"
      ? fillTpl(t.savings.heroDiesel, { n: fmt(totals.dieselLitres) })
      : pump === "electric"
        ? fillTpl(t.savings.heroElectric, { n: fmt(totals.kwh) })
        : t.savings.heroSolar;

  const stats = [
    { icon: ClockIcon, label: t.savings.statHours, value: fillTpl(t.savings.hoursValue, { n: hours }) },
    {
      icon: DropletIcon,
      label: t.savings.statWater,
      // Urdu counts in lakh, but only from 1 lakh up ("0 لاکھ لیٹر" reads oddly).
      value:
        locale === "ur" && totals.waterLitres >= 100_000
          ? fillTpl(t.savings.bigLitresShort, { n: toLakh(totals.waterLitres) })
          : fillTpl(t.savings.litresShort, {
              n: totals.waterLitres >= 1_000_000 ? `${toMillion(totals.waterLitres)}M` : fmt(totals.waterLitres),
            }),
    },
    { icon: CheckIcon, label: t.savings.statFollowed, value: fillTpl(followed.length === 1 ? t.savings.timeValue : t.savings.timesValue, { n: followed.length }) },
  ];

  const dateFmt = new Intl.DateTimeFormat(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "long",
  });

  const accent = pump === "solar" ? "#0B6E99" : "#9A7A1F";

  const share = async () => {
    setSharing(true);
    try {
      const finalHero = pump === "solar" ? bigLitres(totals.waterLitres) : fillTpl(t.savings.rupees, { pkr: fmt(totals.pkr) });
      const blob = await renderShareCard({
        dir,
        brand: t.savings.brand,
        title: t.savings.cardTitle,
        hero: finalHero,
        heroSub,
        stats: stats.map((s) => ({ label: s.label, value: s.value })),
        footer: t.savings.cardFooter,
        accent,
      });
      const what = pump === "solar" ? `${bigLitres(totals.waterLitres)} ${t.savings.heroSolar}` : `${finalHero}`;
      const text = fillTpl(t.savings.shareText, { what });
      const file = new File([blob], "nehri-savings.png", { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, title: t.savings.cardTitle });
      } else {
        setPreview({ url: URL.createObjectURL(blob), text });
      }
    } catch {
      /* user cancelled the share sheet */
    } finally {
      setSharing(false);
    }
  };

  const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  return (
    <div className="min-h-screen w-full max-w-[375px] mx-auto px-4 pt-4 pb-28 flex flex-col gap-4">
      <TopBar />

      <header className="flex flex-col gap-0.5 px-1">
        <h1 className={`font-bold text-ink ${ty(locale, "title")}`}>{t.savings.title}</h1>
        <p className={`text-ink-muted ${ty(locale, "caption")}`}>
          {farm
            ? fillTpl(t.savings.yourCrops, {
                crops: farm.crops.map((c) => t.tanks.crops[c]).join(locale === "ur" ? "، " : ", "),
                acres: farm.acres,
              })
            : t.savings.subtitle}
        </p>
      </header>

      {/* Pump switch: savings follow the pump */}
      <div className="flex flex-col gap-1.5">
        <span className={`px-1 text-ink-muted ${ty(locale, "micro")}`}>{t.savings.pumpLabel}</span>
        <div role="radiogroup" aria-label={t.savings.pumpLabel} className="apple-soft rounded-full p-1 grid grid-cols-3 gap-1">
          {PUMPS.map(({ id, icon: Icon }) => {
            const active = pump === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPump(id)}
                className={`min-h-11 rounded-full inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active ? "tactile-keycap text-ink font-bold" : "text-ink-muted"
                } ${ty(locale, "caption")}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {t.savings.pumps[id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hero count-up */}
      <section
        className="rounded-[24px] p-6 flex flex-col items-center text-center gap-2 border border-wheat/40 rise-in"
        style={{
          background:
            pump === "solar"
              ? "linear-gradient(180deg,#ffffff 0%,#E0F2FE 100%)"
              : "linear-gradient(180deg,#ffffff 0%,#FAF0D2 100%)",
          boxShadow: "0 14px 34px rgba(200,161,58,0.18), inset 0 1px 0 rgba(255,255,255,0.9)",
        }}
      >
        <span
          className={`w-14 h-14 rounded-full icon-well inline-flex items-center justify-center ${
            pump === "solar" ? "bg-water text-white" : "bg-wheat text-white"
          }`}
        >
          {pump === "solar" ? <DropletIcon className="w-7 h-7" /> : <CoinIcon className="w-7 h-7" />}
        </span>
        <p
          aria-live="polite"
          className={`font-bold tabular-nums ${pump === "solar" ? "text-water" : "text-[#8A6A12]"} ${
            locale === "ur" ? "font-urdu text-[40px] leading-[1.9]" : "font-sans text-[42px] leading-[1.15]"
          }`}
        >
          <bdi>{heroText}</bdi>
        </p>
        <p className={`font-bold text-ink ${ty(locale, "body")}`}>{heroSub}</p>
        {pump === "solar" && (
          <p className={`text-ink-muted max-w-[280px] ${ty(locale, "caption")}`}>{t.savings.solarNote}</p>
        )}
      </section>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="apple-card rounded-[18px] p-3 flex flex-col items-center text-center gap-1">
            <Icon className="w-5 h-5 text-water" />
            <span className={`font-bold text-ink ${ty(locale, "small")}`}>{value}</span>
            <span className={`text-ink-muted ${ty(locale, "micro")}`}>{label}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={share}
        disabled={sharing}
        className={`w-full min-h-14 rounded-[18px] text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-70 ${ty(locale, "body")}`}
        style={{
          background: "linear-gradient(180deg,#25B05A 0%,#1A8C46 100%)",
          boxShadow: "0 8px 20px rgba(26,140,70,0.28), inset 0 1px 0 rgba(255,255,255,0.3)",
        }}
      >
        <ShareIcon className="w-5 h-5 shrink-0" />
        {sharing ? t.savings.preparing : t.savings.share}
      </button>

      {/* History */}
      <section className="apple-card rounded-[20px] p-4 flex flex-col">
        <h2 className={`font-bold text-ink pb-1 ${ty(locale, "heading")}`}>{t.savings.historyTitle}</h2>
        <ul className="flex flex-col divide-y divide-outline-variant">
          {entries.length === 0 && (
            <li className="py-3 flex flex-col gap-1">
              <span className={`font-bold text-ink ${ty(locale, "small")}`}>{t.savings.emptyTitle}</span>
              <span className={`text-ink-muted ${ty(locale, "caption")}`}>{t.savings.emptyBody}</span>
            </li>
          )}
          {entries.slice(0, 6).map((e) => {
            const ok = e.decision === "followed";
            const pkr = totalsForHours(e.hours, pump).pkr;
            return (
              <li key={e.id} className="flex items-center gap-3 py-2.5 min-h-12">
                <span
                  className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 ${
                    ok ? "bg-turn-fill text-turn" : "bg-run-fill text-run"
                  }`}
                >
                  {ok ? <CheckIcon className="w-4 h-4" /> : <TubewellOnIcon className="w-4 h-4" />}
                </span>
                <span className="flex flex-col flex-1 min-w-0">
                  <span className={`text-ink ${ty(locale, "small")}`}>
                    {ok ? t.savings.historyFollowed : t.savings.historyOverridden}
                  </span>
                  <span className={`text-ink-muted ${ty(locale, "micro")}`}>
                    {deviceIds.has(e.id) ? (
                      <span className="text-turn font-bold">{t.savings.todayBadge}</span>
                    ) : (
                      dateFmt.format(new Date(e.date))
                    )}
                  </span>
                </span>
                {ok && pump !== "solar" && (
                  <span className={`font-bold text-turn whitespace-nowrap ${ty(locale, "small")}`}>
                    <Tpl
                      text={t.savings.historySaved}
                      values={{ pkr: locale === "ur" ? `+${fmt(pkr)}` : fmt(pkr) }}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Share preview (desktop / browsers without file sharing) */}
      {preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.savings.previewTitle}
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={closePreview}
        >
          <div
            className="w-full max-w-[375px] bg-field rounded-[24px] p-4 flex flex-col gap-3 rise-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.url} alt={t.savings.cardTitle} className="w-full rounded-[16px] shadow-lg" />
            <div className="grid grid-cols-2 gap-2">
              <a
                href={preview.url}
                download="nehri-savings.png"
                className={`min-h-12 rounded-[16px] tactile-keycap text-ink font-bold inline-flex items-center justify-center ${ty(locale, "caption")}`}
              >
                {t.savings.download}
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(preview.text)}`}
                target="_blank"
                rel="noreferrer"
                className={`min-h-12 rounded-[16px] text-white font-bold inline-flex items-center justify-center ${ty(locale, "caption")}`}
                style={{ background: "#1A8C46" }}
              >
                {t.savings.sendWhatsApp}
              </a>
            </div>
            <button
              type="button"
              onClick={closePreview}
              className={`min-h-11 text-ink-muted cursor-pointer ${ty(locale, "caption")}`}
            >
              {t.savings.close}
            </button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
