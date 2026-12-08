// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  riyadhDayKey,
  addDays,
  riyadhDaysRange,
  sortBySchedule,
  buildDaySchedule,
  summarizeDays,
  taskState,
  isTaskLate,
  slotContains,
} from "./order-schedule.ts";

const order = (id, extra = {}) => ({ _id: id, status: "driver_assigned", ...extra });
// 8 Dec 2026, 21:00–23:00 Riyadh
const slot = (startUtc, endUtc) => ({ pickup: { slotStart: startUtc, slotEnd: endUtc } });

test("Riyadh day keys and ranges", () => {
  assert.equal(riyadhDayKey("2026-12-08T21:30:00Z"), "2026-12-09"); // 00:30 Riyadh
  assert.equal(riyadhDayKey("2026-12-08T20:59:00Z"), "2026-12-08");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.deepEqual(riyadhDaysRange("2026-12-08", 7), {
    from: "2026-12-07T21:00:00.000Z",
    to: "2026-12-14T21:00:00.000Z",
  });
});

test("sort by pickup time: soonest first, no time last, stable", () => {
  const a = order("a", slot("2026-12-09T09:00:00Z", "2026-12-09T11:00:00Z"));
  const b = order("b", slot("2026-12-08T18:00:00Z", "2026-12-08T20:00:00Z"));
  const c = order("c");
  const d = order("d", { estimatedPickupTime: "2026-12-08T18:00:00Z" });
  assert.deepEqual(sortBySchedule([c, a, b, d], "pickup").map((o) => o._id), ["b", "d", "a", "c"]);
});

test("day schedule: pickups and deliveries share the same time row", () => {
  const p = order("p", slot("2026-12-08T15:00:00Z", "2026-12-08T17:00:00Z")); // 18–20
  const q = order("q", slot("2026-12-08T06:00:00Z", "2026-12-08T08:00:00Z")); // 09–11
  const d = order("d", {
    status: "ready_for_return",
    actualPickupTime: "2026-12-07T08:00:00Z",
    chosenDeliverySlot: { start: "2026-12-08T15:00:00Z", end: "2026-12-08T17:00:00Z" },
  });
  const other = order("o", slot("2026-12-09T15:00:00Z", "2026-12-09T17:00:00Z"));
  const rows = buildDaySchedule([p, q, d, other], "2026-12-08");
  assert.deepEqual(
    rows.map((r) => [r.key, r.pickups.map((o) => o._id), r.deliveries.map((o) => o._id)]),
    [
      ["09:00-11:00", ["q"], []],
      ["18:00-20:00", ["p"], ["d"]],
    ],
  );
});

test("task state and lateness follow the task the driver is on", () => {
  const picked = order("x", {
    status: "ready_for_return",
    actualPickupTime: "2026-12-07T08:00:00Z",
    isLate: true,
    currentTaskType: "delivery",
  });
  assert.equal(taskState(picked, "pickup"), "done");
  assert.equal(taskState(picked, "delivery"), "open");
  assert.equal(isTaskLate(picked, "pickup"), false);
  assert.equal(isTaskLate(picked, "delivery"), true);
  assert.equal(taskState(order("c", { status: "cancelled" }), "pickup"), "cancelled");
});

test("day summary counts pickups, deliveries, open and late", () => {
  const late = order("l", { ...slot("2026-12-08T15:00:00Z", "2026-12-08T17:00:00Z"), isLate: true, currentTaskType: "pickup" });
  const done = order("d", {
    status: "delivered_to_customer",
    ...slot("2026-12-06T15:00:00Z", "2026-12-06T17:00:00Z"),
    chosenDeliverySlot: { start: "2026-12-08T09:00:00Z", end: "2026-12-08T11:00:00Z" },
  });
  const s = summarizeDays([late, done], ["2026-12-08", "2026-12-09"]);
  assert.deepEqual(s.get("2026-12-08"), { pickups: 1, deliveries: 1, open: 1, late: 1 });
  assert.deepEqual(s.get("2026-12-09"), { pickups: 0, deliveries: 0, open: 0, late: 0 });
});

test("now marker", () => {
  const s = { start: "2026-12-08T15:00:00Z", end: "2026-12-08T17:00:00Z" };
  assert.equal(slotContains(s, Date.parse("2026-12-08T16:00:00Z")), true);
  assert.equal(slotContains(s, Date.parse("2026-12-08T17:00:00Z")), false);
  assert.equal(slotContains({ start: s.start, end: null }, Date.parse("2026-12-08T15:30:00Z")), true);
});
