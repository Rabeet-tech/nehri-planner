import type { Locale } from "@/i18n";

/**
 * Shared type scale so every screen aligns to the same rhythm.
 * Urdu (Noto Nastaliq) needs much taller line-heights than Latin text,
 * otherwise ascenders/descenders collide and get clipped.
 */
export type TypeRole =
  | "display"
  | "title"
  | "heading"
  | "body"
  | "small"
  | "caption"
  | "micro";

const UR: Record<TypeRole, string> = {
  display: "font-urdu text-[28px] leading-[2.05]",
  title: "font-urdu text-[22px] leading-[2.05]",
  heading: "font-urdu text-[18px] leading-[2.0]",
  body: "font-urdu text-[16px] leading-[2.1]",
  small: "font-urdu text-[14px] leading-[2.0]",
  caption: "font-urdu text-[13px] leading-[1.95]",
  micro: "font-urdu text-[12px] leading-[1.85]",
};

const EN: Record<TypeRole, string> = {
  display: "font-sans text-[28px] leading-[1.2] tracking-[-0.01em]",
  title: "font-sans text-[22px] leading-[1.3]",
  heading: "font-sans text-[17px] leading-[1.35]",
  body: "font-sans text-[16px] leading-[1.5]",
  small: "font-sans text-[14px] leading-[1.45]",
  caption: "font-sans text-[13px] leading-[1.4]",
  micro: "font-sans text-[11px] leading-[1.3]",
};

export function ty(locale: Locale, role: TypeRole): string {
  return locale === "ur" ? UR[role] : EN[role];
}
