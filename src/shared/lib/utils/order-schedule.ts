// Pure helpers for "when is this order's pickup / delivery": the day grouping of the
// orders table and the schedule (calendar) page. Times are shown in Riyadh time (UTC+3, no DST).

const RIYADH_OFFSET_MS = 3 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

/** The time fields these helpers read (a subset of Order, so the schedule endpoint can send less). */
export interface SchedulableOrder {
  _id: string;
  status: string;
  pickup?: { slotStart?: string; slotEnd?: string } | null;
  estimatedPickupTime?: string | null;
  actualPickupTime?: string | null;
  chosenDeliverySlot?: { start: string; end: string } | null;
  isLate?: boolean | null;
  currentTaskType?: string | null;
}

export type ScheduleKind = "pickup" | "delivery";

/** Riyadh calendar day of a date, as YYYY-MM-DD */
export function riyadhDayKey(value: string | number | Date) {
  return new Date(new Date(value).getTime() + RIYADH_OFFSET_MS).toISOString().slice(0, 10);
}

/** "HH:mm" in Riyadh time */
function riyadhClock(value: string) {
  return new Date(new Date(value).getTime() + RIYADH_OFFSET_MS).toISOString().slice(11, 16);
}

/** The day key `days` days after `key` */
export function addDays(key: string, days: number) {
  return new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** [from, to) of a Riyadh day, or of `days` days starting at it, as ISO strings */
export function riyadhDaysRange(key: string, days = 1) {
  const from = Date.parse(`${key}T00:00:00+03:00`);
  return { from: new Date(from).toISOString(), to: new Date(from + days * DAY_MS).toISOString() };
}

/** When the pickup is planned: the booked slot, else the estimated time, else when it happened. */
export function pickupWindow(order: SchedulableOrder): { start: string; end: string | null } | null {
  if (order.pickup?.slotStart) return { start: order.pickup.slotStart, end: order.pickup.slotEnd ?? null };
  const at = order.estimatedPickupTime || order.actualPickupTime;
  return at ? { start: at, end: null } : null;
}

/** When the delivery is planned: the slot the client (or an admin) chose. */
export function deliveryWindow(order: SchedulableOrder): { start: string; end: string | null } | null {
  return order.chosenDeliverySlot?.start
    ? { start: order.chosenDeliverySlot.start, end: order.chosenDeliverySlot.end ?? null }
    : null;
}

export function windowOf(order: SchedulableOrder, kind: ScheduleKind) {
  return kind === "pickup" ? pickupWindow(order) : deliveryWindow(order);
}

/** The pickup/delivery day of an order, or "none" */
export function dayOf(order: SchedulableOrder, kind: ScheduleKind) {
  const w = windowOf(order, kind);
  return w ? riyadhDayKey(w.start) : "none";
}

/** Soonest first, orders without a time last. Stable, so the server's order breaks ties. */
export function sortBySchedule<T extends SchedulableOrder>(orders: T[], kind: ScheduleKind): T[] {
  const time = (o: T) => {
    const w = windowOf(o, kind);
    return w ? Date.parse(w.start) : Number.POSITIVE_INFINITY;
  };
  return orders
    .map((o, i) => ({ o, i, t: time(o) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.o);
}

const PICKUP_DONE = new Set([
  "picked_up_from_customer",
  "first_bag_collected",
  "on_way_to_laundry",
  "delivered_to_laundry",
  "at_laundry",
  "ready_for_return",
  "driver_on_way_to_laundry_pickup",
  "driver_arrived_at_laundry_pickup",
  "picked_from_laundry",
  "on_way_to_customer",
  "driver_arrived_at_customer",
  "delivered_to_customer",
  "completed",
]);
const DELIVERY_DONE = new Set(["delivered_to_customer", "completed"]);

/** done / cancelled / still to do, for this task of the order */
export function taskState(order: SchedulableOrder, kind: ScheduleKind): "done" | "cancelled" | "open" {
  if (order.status === "cancelled") return "cancelled";
  if (kind === "pickup" ? order.actualPickupTime || PICKUP_DONE.has(order.status) : DELIVERY_DONE.has(order.status))
    return "done";
  return "open";
}

/** late on this task: the backend's flag is about the task the driver is on now */
export function isTaskLate(order: SchedulableOrder, kind: ScheduleKind) {
  if (!order.isLate || taskState(order, kind) !== "open") return false;
  const task = order.currentTaskType;
  return !task || (kind === "pickup" ? task === "pickup" : task === "delivery");
}

export interface ScheduleSlot<T> {
  /** "09:00-11:00", or "09:30" for a single time */
  key: string;
  start: string;
  end: string | null;
  pickups: T[];
  deliveries: T[];
}

/** One day's orders, by time window (earliest first), pickups and deliveries side by side. */
export function buildDaySchedule<T extends SchedulableOrder>(orders: T[], day: string): ScheduleSlot<T>[] {
  const slots = new Map<string, ScheduleSlot<T>>();
  for (const kind of ["pickup", "delivery"] as const) {
    for (const order of orders) {
      const w = windowOf(order, kind);
      if (!w || riyadhDayKey(w.start) !== day) continue;
      const key = w.end ? `${riyadhClock(w.start)}-${riyadhClock(w.end)}` : riyadhClock(w.start);
      let slot = slots.get(key);
      if (!slot) {
        slot = { key, start: w.start, end: w.end, pickups: [], deliveries: [] };
        slots.set(key, slot);
      }
      (kind === "pickup" ? slot.pickups : slot.deliveries).push(order);
    }
  }
  const list = [...slots.values()].sort(
    (a, b) => a.key.slice(0, 5).localeCompare(b.key.slice(0, 5)) || (b.end ? 1 : 0) - (a.end ? 1 : 0),
  );
  for (const s of list) {
    s.pickups = sortBySchedule(s.pickups, "pickup");
    s.deliveries = sortBySchedule(s.deliveries, "delivery");
  }
  return list;
}

export interface DaySummary {
  pickups: number;
  deliveries: number;
  /** still to do */
  open: number;
  late: number;
}

/** Per day: how many pickups and deliveries, how many are still open and how many are late. */
export function summarizeDays(orders: SchedulableOrder[], days: string[]) {
  const out = new Map<string, DaySummary>(days.map((d) => [d, { pickups: 0, deliveries: 0, open: 0, late: 0 }]));
  for (const order of orders) {
    for (const kind of ["pickup", "delivery"] as const) {
      const s = out.get(dayOf(order, kind));
      if (!s) continue;
      if (kind === "pickup") s.pickups++;
      else s.deliveries++;
      if (taskState(order, kind) === "open") s.open++;
      if (isTaskLate(order, kind)) s.late++;
    }
  }
  return out;
}

/** Does this slot hold the given moment (for the "now" marker)? A single time counts for an hour. */
export function slotContains(slot: { start: string; end: string | null }, now: number) {
  const start = Date.parse(slot.start);
  const end = slot.end ? Date.parse(slot.end) : start + 3600 * 1000;
  return now >= start && now < end;
}
