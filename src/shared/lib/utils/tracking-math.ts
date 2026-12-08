// Pure helpers for the tracking and analytics screens (no imports, so they run
// under `node --test`). Saudi Arabia has no daylight saving: Riyadh is UTC+3.

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** today's date in Riyadh, as YYYY-MM-DD */
export function riyadhToday(now: number = Date.now()) {
  return new Date(now + RIYADH_OFFSET_MS).toISOString().slice(0, 10);
}

/** a Riyadh calendar day "YYYY-MM-DD" → its first and last millisecond, in UTC ISO */
export function riyadhDayRange(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const start = Date.parse(`${day}T00:00:00.000+03:00`);
  if (isNaN(start)) return null;
  return {
    from: new Date(start).toISOString(),
    to: new Date(start + DAY_MS - 1).toISOString(),
  };
}

/** the last `days` days in Riyadh: from 00:00 of the first one until now */
export function lastDaysRange(days: number, now: number = Date.now()) {
  const today = riyadhToday(now);
  const todayStart = Date.parse(`${today}T00:00:00.000+03:00`);
  return {
    from: new Date(todayStart - (days - 1) * DAY_MS).toISOString(),
    to: new Date(now).toISOString(),
  };
}

export interface TimedPoint {
  lat: number;
  lng: number;
  recordedAt: string;
}

/**
 * Where the driver was at `time`: between two recorded points the position is
 * interpolated on a straight line; before the first / after the last it stays put.
 */
export function positionAt(points: TimedPoint[], time: number) {
  if (!points.length) return null;
  const first = points[0];
  if (time <= Date.parse(first.recordedAt)) return { lat: first.lat, lng: first.lng };
  for (let i = 1; i < points.length; i++) {
    const b = points[i];
    const tb = Date.parse(b.recordedAt);
    if (time <= tb) {
      const a = points[i - 1];
      const ta = Date.parse(a.recordedAt);
      const f = tb === ta ? 1 : (time - ta) / (tb - ta);
      return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
    }
  }
  const last = points[points.length - 1];
  return { lat: last.lat, lng: last.lng };
}

/** "late rate" colour band: under 10% good, 10–25% warning, above that bad */
export function lateRateTone(rate: number): "good" | "warn" | "bad" {
  if (rate < 10) return "good";
  if (rate <= 25) return "warn";
  return "bad";
}

/** a sequential light → dark teal scale for the choropleth; 0 is the lightest */
export const CHOROPLETH_COLORS = [
  "#E6F4F1",
  "#BFE3DC",
  "#8CCBC0",
  "#55AE9F",
  "#2A8C7D",
  "#0C6175",
  "#083F4D",
];

export function choroplethColor(value: number, max: number) {
  if (max <= 0 || value <= 0) return CHOROPLETH_COLORS[0];
  const steps = CHOROPLETH_COLORS.length - 1;
  const index = Math.min(steps, Math.max(1, Math.ceil((value / max) * steps)));
  return CHOROPLETH_COLORS[index];
}

/** whole minutes since `since` (never negative); null if the date is invalid */
export function minutesSince(since: string | null | undefined, now: number) {
  if (!since) return null;
  const t = Date.parse(since);
  if (isNaN(t)) return null;
  return Math.max(0, Math.floor((now - t) / 60000));
}

/** A district circle's radius in px: 8 for none, 30 for the biggest. Its area follows the count. */
export function circleRadius(value: number, max: number, min = 8, top = 30) {
  if (max <= 0 || value <= 0) return min;
  return min + (top - min) * Math.sqrt(Math.min(value, max) / max);
}
