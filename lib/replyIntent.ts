/**
 * Understands a farmer's short spoken or typed reply to an alert.
 * Deliberately simple and transparent: keyword rules in both languages,
 * with negation checked first so "نہیں چلاؤں گا" ("I won't run it")
 * is read as agreeing to skip, not as an override.
 */
export type ReplyIntent = "confirm" | "override" | "unclear";

const NEGATED_RUN = /(نہیں\s*چلا|نہ\s*چلا|won'?t\s+run|will\s+not\s+run|not\s+run|don'?t\s+run)/i;
const OVERRIDE = /(پھر\s*بھی|چلاؤں|چلاوں|چلا\s*دوں|چلانا\s*ہے|still|run\s+it|i'?ll\s+run|start\s+it)/i;
const CONFIRM = /(ٹھیک|ٹھیک\s*ہے|بند|جی|ہاں|اچھا|ok(ay)?|theek|thik|fine|yes|skip|agree|sure)/i;

export function classifyReply(text: string): ReplyIntent {
  const s = text.trim();
  if (!s) return "unclear";
  if (NEGATED_RUN.test(s)) return "confirm";
  if (OVERRIDE.test(s)) return "override";
  if (CONFIRM.test(s)) return "confirm";
  return "unclear";
}
