/**
 * Pakistani mobile numbers, however a farmer types them:
 * 03001234567 · 0300 1234567 · 0300-1234567 · +92 300 1234567 · 923001234567
 * and with Urdu keyboard digits (۰۳۰۰…) or Arabic ones (٠٣٠٠…).
 */
export function toLatinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export interface PkMobile {
  /** 10 digits starting with 3, e.g. "3001234567", or "" */
  local: string;
  valid: boolean;
  /** "+92 300 1234567" when valid */
  display: string;
  /** Enough digits typed that a wrong number should be pointed out */
  looksWrong: boolean;
}

export function parsePkMobile(input: string): PkMobile {
  let d = toLatinDigits(input).replace(/\D/g, "");
  if (d.startsWith("0092")) d = d.slice(4);
  else if (d.startsWith("92") && d.length >= 12) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  const valid = /^3\d{9}$/.test(d);
  return {
    local: valid ? d : "",
    valid,
    display: valid ? `+92 ${d.slice(0, 3)} ${d.slice(3)}` : "",
    looksWrong: !valid && d.length >= 10,
  };
}

/** Keep only characters that can be part of a phone number (any digit script). */
export function cleanPhoneInput(s: string): string {
  return s.replace(/[^\d۰-۹٠-٩+\- ]/g, "").slice(0, 18);
}
