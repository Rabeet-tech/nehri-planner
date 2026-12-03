/**
 * Understands a canal turn said out loud, the way farmers say it:
 *   "میری واری منگل کی رات ڈھائی بجے ہے، ڈیڑھ گھنٹہ"
 *   "meri wari mangal ki raat dhai bajay hai, dairh ghanta"
 *   "Tuesday night at 2:30, for 90 minutes"
 * Returns only the parts it found; the farmer confirms or fixes the rest.
 */
import type { CanalTurn, DayKey, Period } from "./farmProfile";

const DAY_WORDS: [DayKey, RegExp][] = [
  ["thu", /(جمعرات|jum[ae]?r[ae]?at|thursday)/i],
  ["fri", /(جمعہ|jum[ae]?a\b|jumma|friday)/i],
  ["mon", /(پیر|سوموار|\bpeer\b|\bpir\b|somwar|monday)/i],
  ["tue", /(منگل|mangal|tuesday)/i],
  ["wed", /(بدھ|\bbudh\b|\bbudh?war\b|wednesday)/i],
  ["sat", /(ہفتہ|ہفتے|\bhafta\b|\bhaftay\b|saturday)/i],
  ["sun", /(اتوار|itwar|itwaar|sunday)/i],
];

const PERIOD_WORDS: [Period, RegExp][] = [
  ["night", /(رات|\braat\b|\brat\b|night|\bam\b)/i],
  ["morning", /(صبح|\bsubah\b|\bsubha\b|morning|دوپہر|dopahar|noon)/i],
  ["evening", /(شام|\bshaam\b|\bsham\b|evening|\bpm\b)/i],
];

const NUMBER_WORDS: Record<string, number> = {
  ایک: 1, دو: 2, تین: 3, چار: 4, پانچ: 5, چھ: 6, سات: 7, آٹھ: 8, نو: 9, دس: 10, گیارہ: 11, بارہ: 12,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chay: 6, chhe: 6, saat: 7, aath: 8,
  nau: 9, das: 10, gyarah: 11, barah: 12, baara: 12,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12,
};

/** Words that are a number on their own: ڈھائی = 2½, ڈیڑھ = 1½, آدھا = ½ */
const STANDALONE: Record<string, number> = {
  ڈھائی: 2.5, dhai: 2.5, dhaai: 2.5, ڈیڑھ: 1.5, dairh: 1.5, derh: 1.5, dedh: 1.5, آدھا: 0.5, adha: 0.5, half: 0.5,
};

/** Words that modify the next number: ساڑھے 3 = 3½, سوا 3 = 3¼, پونے 3 = 2¾ */
const MODIFIERS: Record<string, number> = {
  ساڑھے: 0.5, sarhe: 0.5, saade: 0.5, sade: 0.5, سوا: 0.25, sawa: 0.25, پونے: -0.25, paune: -0.25, pone: -0.25,
};

const HOUR_MARK = /^(بجے|بج|بجی|bajay|baje|bajey|bje|o'?clock|at)$/i;
const DURATION_HOURS = /^(گھنٹہ|گھنٹے|گھنٹا|ghanta|ghantay|ghante|hour|hours|hr|hrs)$/i;
const DURATION_MIN = /^(منٹ|minute|minutes|mins?)$/i;

interface Num {
  value: number;
  end: number; // index after the number
  clock?: { hour: number; minute: number };
}

function readNumber(tokens: string[], i: number): Num | null {
  const tok = tokens[i];
  if (!tok) return null;

  const clock = tok.match(/^(\d{1,2})[:.](\d{2})$/);
  if (clock) {
    const hour = Number(clock[1]);
    const minute = Number(clock[2]);
    return { value: hour + minute / 60, end: i + 1, clock: { hour, minute } };
  }
  if (/^\d+(\.\d+)?$/.test(tok)) {
    let value = Number(tok);
    let end = i + 1;
    // "1 and a half", "one and a half"
    if (tokens[end] === "and" && tokens[end + 1] === "a" && tokens[end + 2] === "half") {
      value += 0.5;
      end += 3;
    }
    return { value, end };
  }
  const lower = tok.toLowerCase();
  if (lower in STANDALONE) return { value: STANDALONE[lower], end: i + 1 };
  if (lower in MODIFIERS) {
    const next = readNumber(tokens, i + 1);
    if (next) return { value: next.value + MODIFIERS[lower], end: next.end };
    return null;
  }
  if (lower in NUMBER_WORDS) {
    let value = NUMBER_WORDS[lower];
    let end = i + 1;
    if (tokens[end] === "and" && tokens[end + 1] === "a" && tokens[end + 2] === "half") {
      value += 0.5;
      end += 3;
    }
    return { value, end };
  }
  return null;
}

export function parseTurn(input: string): Partial<CanalTurn> {
  const text = input.replace(/[،,؟?!۔.](?!\d)/g, " ").replace(/\s+/g, " ").trim();
  const tokens = text.split(" ").map((t) => t.toLowerCase());
  const out: Partial<CanalTurn> = {};

  // Remove the day name first: جمعرات (Thursday) contains رات (night).
  let rest = text;
  for (const [day, re] of DAY_WORDS) {
    if (re.test(text)) {
      out.day = day;
      rest = text.replace(re, " ");
      break;
    }
  }
  for (const [period, re] of PERIOD_WORDS) {
    if (re.test(rest)) {
      out.period = period;
      break;
    }
  }

  const SKIP = /^(کی|کے|ka|ki|ke|for|of|the|hai|ہے)$/i;
  for (let i = 0; i < tokens.length; i++) {
    const num = readNumber(tokens, i);
    if (!num) continue;
    let j = num.end;
    while (j < tokens.length && SKIP.test(tokens[j])) j++;
    const unit = tokens[j] ?? "";

    if (DURATION_HOURS.test(unit) && out.durationMin === undefined) {
      out.durationMin = Math.round(num.value * 60);
      i = j;
      continue;
    }
    if (DURATION_MIN.test(unit) && out.durationMin === undefined) {
      out.durationMin = Math.round(num.value);
      i = j;
      continue;
    }
    const isClockish = num.clock || HOUR_MARK.test(unit) || /^(at)$/i.test(tokens[i - 1] ?? "");
    if (isClockish && out.hour === undefined) {
      const hour = num.clock ? num.clock.hour : Math.floor(num.value);
      const minute = num.clock ? num.clock.minute : Math.round((num.value - Math.floor(num.value)) * 60);
      out.hour = ((hour + 11) % 12) + 1;
      out.minute = minute;
      if (num.clock && hour >= 13) out.period = hour >= 19 ? "night" : "evening";
      i = Math.max(i, num.end - 1);
    }
  }
  return out;
}
