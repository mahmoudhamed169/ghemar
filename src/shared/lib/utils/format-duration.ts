/** "ar" → "ar-SA", "en" → "en-GB" (same choice as riyadh-time.ts) */
function localeTag(locale: string) {
  if (locale.includes("-")) return locale;
  return locale === "ar" ? "ar-SA" : "en-GB";
}

/**
 * A length of time in words, in its largest sensible unit:
 * "45 ثانية", "3 دقائق", "2 ساعات", "4 أيام" (en: "3 minutes", ...).
 */
export function formatDuration(ms: number, locale: string) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const [value, unit] =
    seconds < 60
      ? [seconds, "second"]
      : seconds < 3600
        ? [Math.floor(seconds / 60), "minute"]
        : seconds < 48 * 3600
          ? [Math.floor(seconds / 3600), "hour"]
          : [Math.floor(seconds / 86400), "day"];
  return new Intl.NumberFormat(localeTag(locale), {
    style: "unit",
    unit: unit as string,
    unitDisplay: "long",
  }).format(value as number);
}

/** a 0–100 percent in the page's language; "—" when there was nothing to compare with */
export function formatPercent(value: number | null | undefined, locale: string, signed = false) {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat(localeTag(locale), {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(value / 100);
}

/** a number in the page's language, e.g. 2.69 → "٢٫٦٩" in Arabic */
export function formatNumber(value: number, locale: string, maximumFractionDigits = 0) {
  return new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits }).format(value);
}
