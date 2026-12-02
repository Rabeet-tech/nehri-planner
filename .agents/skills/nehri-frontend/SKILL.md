---
name: nehri-frontend
description: Design system, RTL/LTR layout, typography, and bilingual Urdu/English i18n rules for the Nehri Planner farmer irrigation frontend.
---

# Nehri Planner Frontend Engineering Skill

Every frontend change in `app/`, `components/`, `i18n/`, `styles/`, and `tailwind.config.*` MUST follow these rules.

## 1. Visual Theme: "Canal Water on a Warm Field"
High-contrast (7:1+ target for outdoor sunlight) tokens derived from `stitch_bilingual_farmer_irrigation_app`:

| Token | Hex | Usage |
|---|---|---|
| `field` | `#FBF7EE` | Page background |
| `ink` | `#1F2421` | Primary body text |
| `ink-muted` | `#4A524D` | Secondary / caption text |
| `water` | `#0B6E99` | Brand accent, water, listen/mic actions |
| `wheat` | `#C8A13A` | Crop & savings accent |
| `skip` / `skip-fill` | `#1565C0` on `#E3F0FB` | Skip tubewell verdict text/border & fill |
| `run` / `run-fill` | `#B45309` on `#FDF0DC` | Run tubewell verdict text/border & fill |
| `turn` / `turn-fill` | `#0F766E` on `#DDF3EF` | Canal turn verdict text/border & fill |
| `alert` / `alert-fill` | `#B91C1C` on `#FDE7E7` | Critical alert & crop-stress line |

## 2. Typography & Script Rules
- **Urdu (`lang="ur"`)**: Load `Noto Nastaliq Urdu` via `next/font/google` (`--font-urdu`).
  - Always use generous line-height (`2.0` to `2.2`).
  - **NEVER** truncate Urdu text with `text-ellipsis` or `truncate` — Nastaliq glyphs clip vertically/horizontally when truncated. Let Urdu text wrap naturally.
- **English & Numbers (`lang="en"`, `.font-num`)**: Load `Noto Sans` via `next/font/google` (`--font-sans`).
  - Use Western digits (`4,500`, `2:30`, `18 mm`, `64%`) with `tabular-nums`.
- **Bidirectional Isolation (`<bdi>`)**:
  - Wrap **all** numbers, currency amounts, units, and embedded English words inside `<bdi dir="ltr" className="font-sans tabular-nums">` when rendered inside Urdu text so mixed RTL/LTR strings never jump sides.

## 3. RTL-First Layout & Mobile Accessibility
- Default to Urdu (`lang="ur"`, `dir="rtl"`). Support full English (`lang="en"`, `dir="ltr"`) and `?lang=en` / `?lang=ur` query parameter on initial load.
- Use Tailwind logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) instead of `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*`.
- **Non-mirrored exceptions**: Do NOT mirror play/speaker icons, clocks, audio waveforms, or phone number inputs (`dir="ltr"`).
- **Mobile-first**: Target `360px`–`375px` width (`max-w-[375px]` shell) for budget Android phones with zero horizontal overflow.
- **Touch targets**: Minimum `56px` (`min-h-14`) on all primary buttons and bottom navigation items.

## 4. Bilingual i18n & Domain Terminology
- **Zero hard-coded UI strings**: Every user-facing string must live in `i18n/ur.json` and `i18n/en.json`.
- Use authentic Pakistani farming terms in Urdu:
  - `واری` — canal turn
  - `ٹیوب ویل` — tubewell
  - `پانی کھاتہ` — water ledger
  - `وتر` — soil moisture
  - `گندم` — wheat
  - `گنا` — sugarcane

## 5. Demo & API Data Contract
Keep recommendation state compatible with the backend API contract:
```ts
type VerdictAction = "skip" | "run" | "turn" | "alert";

interface IrrigationRecommendation {
  action: VerdictAction;
  hours: number;
  saving: {
    pkr: number;
    litres: number;
  };
  reason: {
    ur: string;
    en: string;
  };
  audioUrl: string | null;
  trace: AgentTraceStep[];
}
```
