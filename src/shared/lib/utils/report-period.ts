// The period of a report, kept in the URL as ?period=… (plus from / to for a
// custom one). Days are Riyadh days, YYYY-MM-DD; the server turns them into
// whole days. No imports, so it runs under `node --test`.

export const PERIODS = ["today", "last7", "last30", "month", "custom"] as const;
export type Period = (typeof PERIODS)[number];

/** the server refuses more than a year */
export const MAX_PERIOD_DAYS = 366;

const DAY_MS = 24 * 60 * 60 * 1000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00.000Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** a real calendar day: "2026-02-31" is not one */
export function isDay(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toMs(value);
  return !isNaN(ms) && toDay(ms) === value;
}

export function shiftDay(day: string, days: number) {
  return toDay(toMs(day) + days * DAY_MS);
}

/** why a custom range can't be used; null when it is fine */
export function rangeError(from: string, to: string): "incomplete" | "order" | "tooLong" | null {
  if (!isDay(from) || !isDay(to)) return "incomplete";
  if (to < from) return "order";
  if ((toMs(to) - toMs(from)) / DAY_MS + 1 > MAX_PERIOD_DAYS) return "tooLong";
  return null;
}

/**
 * The URL's period as days. Anything missing or wrong falls back to the last 30
 * days. "This month" goes to the month's last day, not to today: the server then
 * compares the days elapsed with the same days of the month before.
 */
export function resolvePeriod(
  raw: { period?: string | null; from?: string | null; to?: string | null },
  today: string,
): { period: Period; from: string; to: string } {
  if (raw.period === "today") return { period: "today", from: today, to: today };
  if (raw.period === "last7") return { period: "last7", from: shiftDay(today, -6), to: today };
  if (raw.period === "month") {
    const [year, month] = today.split("-").map(Number);
    return {
      period: "month",
      from: `${today.slice(0, 7)}-01`,
      to: toDay(Date.UTC(year, month, 0)),
    };
  }
  if (raw.period === "custom" && raw.from && raw.to && !rangeError(raw.from, raw.to)) {
    return { period: "custom", from: raw.from, to: raw.to };
  }
  return { period: "last30", from: shiftDay(today, -29), to: today };
}
