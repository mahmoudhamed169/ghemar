// The API computes deliveryState when it answers, so it goes stale while the
// page stays open. These helpers recompute it from the slot start as time passes.

export type DeliveryStateValue = "not_chosen" | "scheduled" | "due_soon" | "due" | null;

const MINUTE_MS = 60 * 1000;
export const DUE_SOON_MS = 60 * MINUTE_MS;

/**
 * null / "not_chosen" are kept as the API sent them (they only change through
 * a server-side change). Otherwise the state follows the time left to the slot.
 */
export function resolveDeliveryState(
  serverState: DeliveryStateValue | undefined,
  slotStart: string | undefined,
  now: number,
): DeliveryStateValue {
  if (!serverState || serverState === "not_chosen") return serverState ?? null;

  const start = slotStart ? new Date(slotStart).getTime() : NaN;
  if (isNaN(start)) return serverState;

  const msLeft = start - now;
  if (msLeft <= 0) return "due";
  if (msLeft <= DUE_SOON_MS) return "due_soon";
  return "scheduled";
}

/** whole minutes left to the slot start, never below 1 */
export function minutesUntil(slotStart: string, now: number) {
  const msLeft = new Date(slotStart).getTime() - now;
  return Math.max(1, Math.ceil(msLeft / MINUTE_MS));
}

const RIYADH_OFFSET_MS = 3 * 60 * MINUTE_MS;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** whole Riyadh calendar days from now to the instant: 0 = today, 1 = tomorrow, -1 = yesterday */
export function riyadhDayOffset(value: string, now: number) {
  const day = (ms: number) => Math.floor((ms + RIYADH_OFFSET_MS) / DAY_MS);
  const ms = new Date(value).getTime();
  return isNaN(ms) ? null : day(ms) - day(now);
}

/**
 * The time left to an instant, ready to show: minutes under an hour, hours and
 * minutes under a day, days and hours beyond. null once it is reached (or invalid).
 */
export function timeLeftParts(value: string, now: number) {
  const ms = new Date(value).getTime() - now;
  if (isNaN(ms) || ms <= 0) return null;
  const total = Math.ceil(ms / MINUTE_MS);
  if (total < 60) return { days: 0, hours: 0, minutes: total };
  if (total < 24 * 60) return { days: 0, hours: Math.floor(total / 60), minutes: total % 60 };
  const hours = Math.floor(total / 60);
  return { days: Math.floor(hours / 24), hours: hours % 24, minutes: 0 };
}
