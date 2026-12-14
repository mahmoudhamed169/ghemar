import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";

/** "2026-12" → "ديسمبر ٢٠٢٦" / "Dec 2026"; always the Gregorian month it is */
export function monthLabel(month: string, locale: string) {
  return (
    formatRiyadhDate(`${month}-01T12:00:00+03:00`, locale, {
      month: "short",
      year: "numeric",
      calendar: "gregory",
    }) ?? month
  );
}
