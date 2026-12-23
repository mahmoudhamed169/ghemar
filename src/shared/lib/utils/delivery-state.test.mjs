// Run with: npm test   (Node's built-in runner, no extra dependency)
import { test } from "node:test";
import assert from "node:assert/strict";
import { minutesUntil, resolveDeliveryState } from "./delivery-state.ts";

const NOW = Date.parse("2026-10-09T12:00:00.000Z");
const inMinutes = (m) => new Date(NOW + m * 60 * 1000).toISOString();

test("null and not_chosen are kept as the API sent them", () => {
  assert.equal(resolveDeliveryState(null, inMinutes(10), NOW), null);
  assert.equal(resolveDeliveryState(undefined, inMinutes(10), NOW), null);
  assert.equal(resolveDeliveryState("not_chosen", undefined, NOW), "not_chosen");
});

test("state follows the time left to the slot start", () => {
  assert.equal(resolveDeliveryState("scheduled", inMinutes(61), NOW), "scheduled");
  assert.equal(resolveDeliveryState("scheduled", inMinutes(60), NOW), "due_soon");
  assert.equal(resolveDeliveryState("scheduled", inMinutes(35), NOW), "due_soon");
  assert.equal(resolveDeliveryState("due_soon", inMinutes(0), NOW), "due");
  assert.equal(resolveDeliveryState("scheduled", inMinutes(-5), NOW), "due");
});

test("a stale server state moves back when the slot was pushed later", () => {
  assert.equal(resolveDeliveryState("due", inMinutes(180), NOW), "scheduled");
});

test("a missing or invalid slot start leaves the server state alone", () => {
  assert.equal(resolveDeliveryState("due_soon", undefined, NOW), "due_soon");
  assert.equal(resolveDeliveryState("scheduled", "nope", NOW), "scheduled");
});

test("minutesUntil rounds up and never goes below one", () => {
  assert.equal(minutesUntil(inMinutes(35), NOW), 35);
  assert.equal(minutesUntil(new Date(NOW + 30 * 1000).toISOString(), NOW), 1);
  assert.equal(minutesUntil(inMinutes(-3), NOW), 1);
});

test("riyadhDayOffset counts Riyadh calendar days, not 24-hour spans", async () => {
  const { riyadhDayOffset } = await import("./delivery-state.ts");
  // 20:00 UTC = 23:00 Riyadh; 21:30 UTC is already the next day in Riyadh
  const now = Date.parse("2026-10-09T20:00:00.000Z");
  assert.equal(riyadhDayOffset("2026-10-09T20:30:00.000Z", now), 0);
  assert.equal(riyadhDayOffset("2026-10-09T21:30:00.000Z", now), 1);
  assert.equal(riyadhDayOffset("2026-10-10T20:59:00.000Z", now), 1);
  assert.equal(riyadhDayOffset("2026-10-10T21:00:00.000Z", now), 2);
  assert.equal(riyadhDayOffset("2026-10-08T21:00:00.000Z", now), 0);
  assert.equal(riyadhDayOffset("2026-10-08T20:59:00.000Z", now), -1);
  assert.equal(riyadhDayOffset("nope", now), null);
});

test("timeLeftParts: minutes, then hours and minutes, then days and hours", async () => {
  const { timeLeftParts } = await import("./delivery-state.ts");
  assert.equal(timeLeftParts(inMinutes(0), NOW), null);
  assert.equal(timeLeftParts(inMinutes(-5), NOW), null);
  assert.deepEqual(timeLeftParts(inMinutes(0.2), NOW), { days: 0, hours: 0, minutes: 1 });
  assert.deepEqual(timeLeftParts(inMinutes(59), NOW), { days: 0, hours: 0, minutes: 59 });
  assert.deepEqual(timeLeftParts(inMinutes(60), NOW), { days: 0, hours: 1, minutes: 0 });
  assert.deepEqual(timeLeftParts(inMinutes(200), NOW), { days: 0, hours: 3, minutes: 20 });
  assert.deepEqual(timeLeftParts(inMinutes(24 * 60), NOW), { days: 1, hours: 0, minutes: 0 });
  assert.deepEqual(timeLeftParts(inMinutes(50 * 60 + 30), NOW), { days: 2, hours: 2, minutes: 0 });
});
