"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HoldToTalk } from "@/components/HoldToTalk";
import {
  BackIcon,
  BoltIcon,
  CheckIcon,
  CottonIcon,
  FuelIcon,
  MinusIcon,
  PlusIcon,
  RiceIcon,
  SolarIcon,
  SugarcaneIcon,
  TubewellOffIcon,
  WheatIcon,
} from "@/components/Icons";
import { LangSwitch } from "@/components/LangSwitch";
import { Bdi, fillTpl, Tpl, useI18n } from "@/components/LanguageProvider";
import { SpeakButton } from "@/components/SpeakButton";
import {
  DAYS,
  saveFarmProfile,
  setDemoMode,
  type CanalTurn,
  type CropKey,
  type FarmProfile,
  type Period,
  type PumpKey,
  type SoilKey,
} from "@/lib/farmProfile";
import { parseTurn } from "@/lib/parseTurn";
import { pickVoice } from "@/lib/useVoicePlayback";
import { ty } from "@/lib/type";

const TOTAL = 7;
const DEMO_OTP = "123456";
const DEFAULT_TURN: CanalTurn = { day: "tue", hour: 2, minute: 30, period: "night", durationMin: 90 };

/* ---------- small building blocks ---------- */

function Tile({
  selected,
  onClick,
  icon,
  label,
  tone = "water",
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  tone?: "water" | "run";
}) {
  const { locale } = useI18n();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onClick}
      className={`relative min-h-24 rounded-[20px] p-3 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
        selected
          ? `${tone === "water" ? "bg-water-fill ring-water text-water" : "bg-run-fill ring-run text-run"} ring-2 shadow-sm`
          : "apple-card text-ink"
      }`}
    >
      {selected && (
        <span className="absolute top-2 end-2 w-5 h-5 rounded-full bg-water text-white inline-flex items-center justify-center">
          <CheckIcon className="w-3.5 h-3.5" />
        </span>
      )}
      <span className="w-11 h-11 inline-flex items-center justify-center">{icon}</span>
      <span className={`font-bold ${ty(locale, "small")}`}>{label}</span>
    </button>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  const { locale } = useI18n();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`min-h-11 px-3.5 rounded-full transition-all cursor-pointer active:scale-95 ${
        selected ? "bg-water text-white font-bold shadow-sm" : "tactile-keycap text-ink"
      } ${ty(locale, "caption")}`}
    >
      {children}
    </button>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n();
  return <span className={`px-1 font-bold text-ink-muted ${ty(locale, "caption")}`}>{children}</span>;
}

function SoilSwatch({ kind }: { kind: SoilKey }) {
  const fill = kind === "sandy" ? "#E3C98F" : kind === "loam" ? "#9C7A52" : "#7A5C46";
  return (
    <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill={fill} />
      {kind === "sandy" &&
        [
          [12, 14],
          [22, 10],
          [28, 20],
          [16, 24],
          [24, 28],
          [10, 20],
          [20, 18],
        ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#fff8e6" opacity="0.8" />)}
      {kind === "loam" &&
        [
          [13, 15, 3],
          [25, 13, 2.5],
          [20, 25, 3.5],
          [28, 24, 2],
        ].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#6E5236" opacity="0.6" />)}
      {kind === "clay" && (
        <g stroke="#5A4232" strokeWidth="1.6" strokeLinecap="round" opacity="0.8">
          <path d="M9 15h22M8 21h24M10 27h20" />
        </g>
      )}
    </svg>
  );
}

/* ---------- the flow ---------- */

export default function OnboardingPage() {
  const { locale, t, setLocale } = useI18n();
  const o = t.onboarding;
  const [step, setStep] = useState(0);

  const [name, setName] = useState("");
  const [district, setDistrict] = useState<number | null>(null);
  const [crops, setCrops] = useState<CropKey[]>([]);
  const [sowing, setSowing] = useState<FarmProfile["sowing"] | null>(null);
  const [acres, setAcres] = useState(12);
  const [soil, setSoil] = useState<SoilKey | null>(null);
  const [turn, setTurn] = useState<CanalTurn | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [parseCount, setParseCount] = useState(0);
  const [pump, setPump] = useState<PumpKey | null>(null);
  const [water, setWater] = useState<"sweet" | "salty">("sweet");
  const [phone, setPhone] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);

  const phoneDigits = phone.replace(/\D/g, "").replace(/^0/, "");
  const phoneValid = /^3\d{9}$/.test(phoneDigits);
  const phoneDisplay = phoneValid ? `+92 ${phoneDigits.slice(0, 3)} ${phoneDigits.slice(3)}` : "";

  const canNext = [
    true,
    name.trim().length >= 2 && district !== null,
    crops.length > 0 && sowing !== null,
    acres > 0 && soil !== null,
    turn !== null,
    pump !== null,
    false, // phone step has its own buttons
  ][step];

  const turnSummary = (tn: CanalTurn) =>
    fillTpl(o.turn.summary, {
      day: o.days[tn.day],
      period: o.turn.periods[tn.period],
      time: `${tn.hour}:${String(tn.minute).padStart(2, "0")}`,
      min: tn.durationMin,
    });

  const onHeard = (text: string) => {
    const parsed = parseTurn(text);
    setHeard(text);
    setTurn((prev) => ({ ...DEFAULT_TURN, ...(prev ?? {}), ...parsed }));
    setParseCount((n) => n + 1);
  };

  const patchTurn = (patch: Partial<CanalTurn>) => setTurn((prev) => ({ ...(prev ?? DEFAULT_TURN), ...patch }));

  const verify = () => {
    if (code.trim() !== DEMO_OTP) {
      setCodeError(true);
      return;
    }
    saveFarmProfile({
      name: name.trim(),
      district: o.districts[district ?? 0],
      crops,
      sowing: sowing ?? "1m",
      acres,
      soil: soil ?? "loam",
      turn: turn ?? DEFAULT_TURN,
      pump: pump ?? "diesel",
      water,
      phone: `+92${phoneDigits}`,
      createdAt: new Date().toISOString(),
    });
    setDemoMode(false);
    setStep(TOTAL);
  };

  const titles = [o.language.title, o.you.title, o.crop.title, o.land.title, o.turn.title, o.pump.title, o.phone.title];
  const langQuery = locale === "en" ? "?lang=en" : "";

  /* ---------- done ---------- */
  if (step >= TOTAL) {
    return (
      <div className="min-h-[100dvh] w-full max-w-[375px] mx-auto px-4 py-6 flex flex-col items-center justify-center gap-5 text-center">
        <span className="w-20 h-20 rounded-full bg-turn text-white icon-well inline-flex items-center justify-center rise-in">
          <CheckIcon className="w-10 h-10" />
        </span>
        <h1 className={`font-bold text-ink ${ty(locale, "display")}`}>{o.done.title}</h1>
        <p className={`text-ink-muted ${ty(locale, "body")}`}>{o.done.body}</p>
        <div className="apple-card rounded-[20px] p-4 w-full flex flex-col gap-1 text-start">
          <span className={`font-bold text-ink ${ty(locale, "heading")}`}>{name}</span>
          <span className={`text-ink-muted ${ty(locale, "caption")}`}>
            {o.districts[district ?? 0]} · <Bdi>{acres}</Bdi> {o.land.acresUnit} ·{" "}
            {crops.map((c) => o.crops[c]).join("، ")}
          </span>
          {turn && <span className={`text-turn font-bold ${ty(locale, "caption")}`}>{turnSummary(turn)}</span>}
        </div>
        <Link
          href={`/${langQuery}`}
          className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold inline-flex items-center justify-center ${ty(locale, "body")}`}
        >
          {o.done.goToday}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full max-w-[375px] mx-auto px-4 pt-4 flex flex-col gap-4">
      {/* Top: back, progress, language */}
      <div className="flex items-center gap-3">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            aria-label={o.back}
            className="w-11 h-11 rounded-full tactile-keycap text-ink inline-flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
          >
            <BackIcon className="w-5 h-5" />
          </button>
        ) : (
          <Link
            href={`/welcome${langQuery}`}
            className={`min-h-11 px-3 rounded-full text-ink-muted inline-flex items-center shrink-0 ${ty(locale, "caption")}`}
          >
            {o.skipForNow}
          </Link>
        )}
        <div
          className="flex-1 h-2 rounded-full apple-soft overflow-hidden"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full rounded-full bg-water transition-[width] duration-300"
            style={{ width: `${((step + 1) / TOTAL) * 100}%` }}
          />
        </div>
        <LangSwitch />
      </div>

      {/* Question */}
      <div className="flex items-start justify-between gap-3 px-1">
        <div className="flex flex-col min-w-0">
          <span className={`text-ink-muted ${ty(locale, "micro")}`}>
            <Tpl text={o.stepLine} values={{ n: step + 1, total: TOTAL }} />
          </span>
          <h1 className={`font-bold text-ink ${ty(locale, "title")}`}>{titles[step]}</h1>
        </div>
        <SpeakButton
          key={`${step}-${locale}`}
          speechText={titles[step]}
          variant="keycap"
          size="sm"
          labelOverride={t.verdict.listen}
          className="shrink-0 mt-1"
        />
      </div>

      <main key={step} className="flex-1 flex flex-col gap-4 rise-in">
        {/* 1. Language */}
        {step === 0 && (
          <>
            <div className="grid grid-cols-1 gap-3">
              {(["ur", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={locale === lang}
                  lang={lang}
                  onClick={() => {
                    setLocale(lang);
                    // Greet only in a real voice for that language (never Urdu in an English voice).
                    const voice = pickVoice(lang);
                    if (voice) {
                      const u = new SpeechSynthesisUtterance(
                        lang === "ur" ? "السلام علیکم! نہری پلانر میں خوش آمدید۔" : "Welcome to Nehri Planner!",
                      );
                      u.voice = voice;
                      u.lang = voice.lang;
                      try {
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(u);
                      } catch {
                        /* no speech engine */
                      }
                    }
                  }}
                  className={`min-h-24 rounded-[22px] px-5 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    locale === lang ? "bg-water-fill ring-2 ring-water" : "apple-card"
                  }`}
                >
                  <span
                    className={
                      lang === "ur"
                        ? "font-urdu text-[30px] leading-[2] text-ink font-bold"
                        : "font-sans text-[26px] text-ink font-bold"
                    }
                  >
                    {lang === "ur" ? "اردو" : "English"}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-full inline-flex items-center justify-center ${
                      locale === lang ? "bg-water text-white" : "apple-soft"
                    }`}
                  >
                    {locale === lang && <CheckIcon className="w-4 h-4" />}
                  </span>
                </button>
              ))}
            </div>
            <p className={`px-1 text-ink-muted ${ty(locale, "caption")}`}>{o.language.hint}</p>
          </>
        )}

        {/* 2. You */}
        {step === 1 && (
          <>
            <label className="flex flex-col gap-1.5">
              <Label>{o.you.nameLabel}</Label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={o.you.namePlaceholder}
                autoComplete="name"
                className={`min-h-14 rounded-[16px] apple-soft px-4 text-ink placeholder:text-ink-muted/60 outline-none focus:ring-2 focus:ring-water ${ty(locale, "body")}`}
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <Label>{o.you.districtLabel}</Label>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {o.districts.map((d, i) => (
                  <Chip key={d} selected={district === i} onClick={() => setDistrict(i)}>
                    {d}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 3. Crop */}
        {step === 2 && (
          <>
            <p className={`px-1 -mt-2 text-ink-muted ${ty(locale, "caption")}`}>{o.crop.hint}</p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["wheat", <WheatIcon key="w" className="w-9 h-9" />],
                  ["rice", <RiceIcon key="r" className="w-9 h-9" />],
                  ["sugarcane", <SugarcaneIcon key="s" className="w-9 h-9" />],
                  ["cotton", <CottonIcon key="c" className="w-9 h-9" />],
                ] as [CropKey, React.ReactNode][]
              ).map(([id, icon]) => (
                <Tile
                  key={id}
                  selected={crops.includes(id)}
                  onClick={() => setCrops((cs) => (cs.includes(id) ? cs.filter((c) => c !== id) : [...cs, id]))}
                  icon={icon}
                  label={o.crops[id]}
                />
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{o.crop.sowingLabel}</Label>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {(Object.keys(o.crop.sowing) as FarmProfile["sowing"][]).map((k) => (
                  <Chip key={k} selected={sowing === k} onClick={() => setSowing(k)}>
                    <BdiLabel text={o.crop.sowing[k]} />
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 4. Land */}
        {step === 3 && (
          <>
            <section className="apple-card rounded-[22px] p-4 flex flex-col items-center gap-2">
              <div className="flex items-center justify-between w-full gap-3">
                <button
                  type="button"
                  aria-label={o.land.less}
                  onClick={() => setAcres((a) => Math.max(0.5, Math.round((a - (a > 5 ? 1 : 0.5)) * 2) / 2))}
                  className="w-14 h-14 rounded-full tactile-keycap text-ink inline-flex items-center justify-center cursor-pointer active:scale-95"
                >
                  <MinusIcon className="w-6 h-6" />
                </button>
                <div className="flex flex-col items-center">
                  <Bdi className="text-[44px] font-bold text-ink leading-none">{acres}</Bdi>
                  <span className={`text-ink-muted ${ty(locale, "small")}`}>{o.land.acresUnit}</span>
                </div>
                <button
                  type="button"
                  aria-label={o.land.more}
                  onClick={() => setAcres((a) => Math.min(500, a + (a >= 5 ? 1 : 0.5)))}
                  className="w-14 h-14 rounded-full tactile-primary text-white inline-flex items-center justify-center cursor-pointer active:scale-95"
                >
                  <PlusIcon className="w-6 h-6" />
                </button>
              </div>
              <span className={`text-ink-muted ${ty(locale, "caption")}`}>
                <Tpl text={o.land.kanalLine} values={{ n: acres * 8 }} />
              </span>
            </section>
            <div className="flex flex-col gap-1.5">
              <Label>{o.land.soilLabel}</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["sandy", "loam", "clay"] as SoilKey[]).map((k) => (
                  <Tile key={k} selected={soil === k} onClick={() => setSoil(k)} icon={<SoilSwatch kind={k} />} label={o.land.soils[k]} />
                ))}
              </div>
            </div>
          </>
        )}

        {/* 5. Canal turn by voice */}
        {step === 4 && (
          <>
            <div className="flex flex-col gap-1 px-1 -mt-2">
              <p className={`text-ink-muted ${ty(locale, "caption")}`}>{o.turn.hint}</p>
              <p className={`text-ink ${ty(locale, "caption")}`}>{o.turn.example}</p>
            </div>
            <HoldToTalk layout="hero" onResult={onHeard} fallbackText={o.turn.fallback} idleLabel={o.turn.hint} />

            {heard && (
              <div className="rise-in self-end max-w-[90%] rounded-[18px] rounded-ee-[6px] bg-water text-white px-4 py-2.5">
                <span className={`block opacity-80 ${ty(locale, "micro")}`}>{o.turn.heard}</span>
                <span className={ty(locale, "small")}>«{heard}»</span>
              </div>
            )}

            {turn ? (
              <section className="rise-in apple-card rounded-[22px] p-4 flex flex-col gap-3 border-2 border-turn/40">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-bold text-turn ${ty(locale, "caption")}`}>{o.turn.cardTitle}</span>
                  <SpeakButton
                    key={parseCount}
                    speechText={`${o.turn.heard}: ${turnSummary(turn)}`}
                    variant="keycap"
                    size="sm"
                    autoPlay={parseCount > 0}
                  />
                </div>
                <p className={`font-bold text-ink ${ty(locale, "title")}`}>{turnSummary(turn)}</p>
                <p className={`text-ink-muted ${ty(locale, "micro")}`}>{o.turn.fixHint}</p>

                <Label>{o.turn.dayLabel}</Label>
                <div role="radiogroup" className="grid grid-cols-7 gap-1">
                  {DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={turn.day === d}
                      onClick={() => patchTurn({ day: d })}
                      className={`min-h-11 rounded-[12px] cursor-pointer ${
                        turn.day === d ? "bg-turn text-white font-bold" : "apple-soft text-ink"
                      } ${locale === "ur" ? "font-urdu text-[11px] leading-[1.8]" : "font-sans text-[12px]"}`}
                    >
                      {o.days[d]}
                    </button>
                  ))}
                </div>

                <Label>{o.turn.timeLabel}</Label>
                <div className="flex items-center gap-2">
                  <div role="radiogroup" className="apple-soft rounded-full p-1 grid grid-cols-3 gap-1 flex-1">
                    {(["night", "morning", "evening"] as Period[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        role="radio"
                        aria-checked={turn.period === p}
                        onClick={() => patchTurn({ period: p })}
                        className={`min-h-10 rounded-full cursor-pointer ${
                          turn.period === p ? "tactile-keycap font-bold text-ink" : "text-ink-muted"
                        } ${ty(locale, "micro")}`}
                      >
                        {o.turn.periods[p]}
                      </button>
                    ))}
                  </div>
                  <div dir="ltr" className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="−30 min"
                      onClick={() => {
                        const total = (turn.hour % 12) * 60 + turn.minute - 30;
                        const m = (total + 720) % 720;
                        patchTurn({ hour: Math.floor(m / 60) || 12, minute: m % 60 });
                      }}
                      className="w-10 h-10 rounded-full tactile-keycap inline-flex items-center justify-center cursor-pointer"
                    >
                      <MinusIcon className="w-4 h-4" />
                    </button>
                    <span className="font-sans font-bold tabular-nums text-[18px] w-12 text-center">
                      {turn.hour}:{String(turn.minute).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      aria-label="+30 min"
                      onClick={() => {
                        const total = (turn.hour % 12) * 60 + turn.minute + 30;
                        const m = total % 720;
                        patchTurn({ hour: Math.floor(m / 60) || 12, minute: m % 60 });
                      }}
                      className="w-10 h-10 rounded-full tactile-keycap inline-flex items-center justify-center cursor-pointer"
                    >
                      <PlusIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <Label>{o.turn.durationLabel}</Label>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {[30, 60, 90, 120, 180].map((m) => (
                    <Chip key={m} selected={turn.durationMin === m} onClick={() => patchTurn({ durationMin: m })}>
                      <Tpl text={o.turn.durationValue} values={{ n: m }} />
                    </Chip>
                  ))}
                </div>
              </section>
            ) : (
              <button
                type="button"
                onClick={() => setTurn(DEFAULT_TURN)}
                className={`self-center min-h-11 px-4 text-water font-bold underline underline-offset-4 cursor-pointer ${ty(locale, "caption")}`}
              >
                {o.turn.fixHint}
              </button>
            )}
          </>
        )}

        {/* 6. Pump */}
        {step === 5 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["diesel", <FuelIcon key="d" className="w-9 h-9" />],
                  ["electric", <BoltIcon key="e" className="w-9 h-9" />],
                  ["solar", <SolarIcon key="s" className="w-9 h-9" />],
                  ["none", <TubewellOffIcon key="n" className="w-9 h-9" />],
                ] as [PumpKey, React.ReactNode][]
              ).map(([id, icon]) => (
                <Tile key={id} selected={pump === id} onClick={() => setPump(id)} icon={icon} label={o.pump.pumps[id]} tone="run" />
              ))}
            </div>
            {pump && pump !== "none" && (
              <div className="flex flex-col gap-1.5 rise-in">
                <Label>{o.pump.waterLabel}</Label>
                <div role="radiogroup" className="flex gap-2">
                  {(["sweet", "salty"] as const).map((w) => (
                    <Chip key={w} selected={water === w} onClick={() => setWater(w)}>
                      {o.pump.water[w]}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* 7. Phone + OTP */}
        {step === 6 && (
          <>
            <p className={`px-1 -mt-2 text-ink-muted ${ty(locale, "small")}`}>{o.phone.hint}</p>
            {!codeSent ? (
              <>
                <label className="flex flex-col gap-1.5">
                  <Label>{o.phone.phoneLabel}</Label>
                  <div dir="ltr" className="flex items-center gap-2 min-h-14 rounded-[16px] apple-soft px-4 focus-within:ring-2 focus-within:ring-water">
                    <span className="font-sans font-bold text-ink-muted text-[17px]">+92</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, "").slice(0, 13))}
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="300 1234567"
                      className="flex-1 min-w-0 bg-transparent outline-none font-sans text-[19px] tracking-wide tabular-nums text-ink placeholder:text-ink-muted/50"
                    />
                  </div>
                </label>
                <button
                  type="button"
                  disabled={!phoneValid}
                  onClick={() => setCodeSent(true)}
                  className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${ty(locale, "body")}`}
                >
                  {o.phone.sendCode}
                </button>
              </>
            ) : (
              <>
                <p className={`px-1 text-ink ${ty(locale, "small")}`}>
                  <Tpl text={o.phone.codeSent} values={{ phone: phoneDisplay }} />
                </p>
                <label className="flex flex-col gap-1.5">
                  <Label>{o.phone.codeLabel}</Label>
                  <input
                    dir="ltr"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setCodeError(false);
                    }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="••••••"
                    className={`min-h-14 rounded-[16px] apple-soft px-4 text-center font-sans text-[26px] tracking-[0.5em] tabular-nums text-ink outline-none focus:ring-2 ${
                      codeError ? "ring-2 ring-alert" : "focus:ring-water"
                    }`}
                  />
                </label>
                <span className={`px-1 ${codeError ? "text-alert font-bold" : "text-ink-muted"} ${ty(locale, "caption")}`}>
                  {codeError ? o.phone.wrongCode : <Tpl text={o.phone.demoCode} values={{ code: DEMO_OTP }} />}
                </span>
                <button
                  type="button"
                  disabled={code.length !== 6}
                  onClick={verify}
                  className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold disabled:opacity-40 cursor-pointer ${ty(locale, "body")}`}
                >
                  {o.finish}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCodeSent(false);
                    setCode("");
                  }}
                  className={`self-center min-h-11 px-3 text-ink-muted underline underline-offset-4 cursor-pointer ${ty(locale, "caption")}`}
                >
                  {o.phone.changeNumber}
                </button>
              </>
            )}
          </>
        )}
      </main>

      {/* Next */}
      {step < 6 && (
        <div className="sticky bottom-0 -mx-4 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-field via-field to-field/0">
          <button
            type="button"
            disabled={!canNext}
            onClick={() => setStep((s) => s + 1)}
            className={`w-full min-h-14 rounded-[18px] tactile-primary text-white font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition-transform ${ty(locale, "body")}`}
          >
            {o.next}
          </button>
        </div>
      )}
    </div>
  );
}

/** Sowing chips mix Urdu words and digits ("2 ہفتے پہلے"). */
function BdiLabel({ text }: { text: string }) {
  const parts = text.split(/(\d+)/);
  return (
    <>
      {parts.map((p, i) => (/^\d+$/.test(p) ? <Bdi key={i}>{p}</Bdi> : <React.Fragment key={i}>{p}</React.Fragment>))}
    </>
  );
}
