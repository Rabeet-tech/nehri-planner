/**
 * Routes a spoken question/answer to the agent that owns it — a small,
 * transparent stand-in for the backend orchestrator's routing.
 * Understands Urdu script, Roman Urdu ("theek hai, skip kar diya")
 * and English, including mixed sentences.
 */
export type AskIntent = "confirmSkip" | "override" | "soilDry" | "nextTurn" | "rain" | "savings" | "unknown";

export type AgentKey = "scheduleWeather" | "cropWater" | "actionAlert";

const RULES: { intent: AskIntent; re: RegExp }[] = [
  // Soil feedback first: "زمین سوکھی ہے" / "zameen sukhi hai" / "soil is dry"
  { intent: "soilDry", re: /(سوکھ|خشک|sukh|sookh|khushk|dry|wilt|مرجھا)/i },
  // "I won't run it" counts as agreeing to skip
  { intent: "confirmSkip", re: /(نہیں\s*چلا|نہ\s*چلا|nahi\s*chala|won'?t\s+run|not\s+run)/i },
  { intent: "override", re: /(پھر\s*بھی|چلاؤں|چلاوں|phir\s*bhi|chalaun|still\s+run|i'?ll\s+run)/i },
  { intent: "nextTurn", re: /(واری|باری|wari|waari|bari|turn|کب\s*ہے)/i },
  { intent: "rain", re: /(بارش|barish|baarish|rain|موسم|mausam|weather)/i },
  { intent: "savings", re: /(بچت|bachat|saving|کتنے\s*پیسے|paise|rupees)/i },
  { intent: "confirmSkip", re: /(ٹھیک|skip|theek|thik|ok(ay)?|بند|جی\s*ہاں|ہاں|yes|fine)/i },
];

export function routeAsk(text: string): AskIntent {
  const s = text.trim();
  if (!s) return "unknown";
  for (const rule of RULES) if (rule.re.test(s)) return rule.intent;
  return "unknown";
}

export const AGENT_FOR: Record<AskIntent, AgentKey | null> = {
  confirmSkip: "actionAlert",
  override: "actionAlert",
  soilDry: "cropWater",
  nextTurn: "scheduleWeather",
  rain: "scheduleWeather",
  savings: "actionAlert",
  unknown: null,
};
