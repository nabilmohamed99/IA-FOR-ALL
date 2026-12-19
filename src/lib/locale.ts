import type { Locale } from "./types";
export const tr = (locale: Locale, fr: string, en: string) => locale === "fr" ? fr : en;
export function format(locale: Locale, value: number, digits=2) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits:digits, minimumFractionDigits:digits }).format(value);
}
