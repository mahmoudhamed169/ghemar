import { test } from "node:test";
import assert from "node:assert/strict";
import { isDay, rangeError, resolvePeriod, shiftDay } from "./report-period.ts";

const TODAY = "2026-12-14";

test("presets are whole days that include today", () => {
  assert.deepEqual(resolvePeriod({ period: "today" }, TODAY), { period: "today", from: TODAY, to: TODAY });
  assert.deepEqual(resolvePeriod({ period: "last7" }, TODAY), { period: "last7", from: "2026-12-08", to: TODAY });
  assert.deepEqual(resolvePeriod({}, TODAY), { period: "last30", from: "2026-11-15", to: TODAY });
});

test("this month runs to its last day", () => {
  assert.deepEqual(resolvePeriod({ period: "month" }, TODAY), { period: "month", from: "2026-12-01", to: "2026-12-31" });
  assert.equal(resolvePeriod({ period: "month" }, "2028-02-03").to, "2028-02-29");
});

test("a custom range is used only when it is valid", () => {
  assert.deepEqual(resolvePeriod({ period: "custom", from: "2026-12-01", to: "2026-12-05" }, TODAY), {
    period: "custom", from: "2026-12-01", to: "2026-12-05",
  });
  for (const bad of [
    { from: "2026-12-05", to: "2026-12-01" },
    { from: "2026-12-05" },
    { from: "2026-02-31", to: "2026-03-05" },
    { from: "2025-01-01", to: "2026-12-01" },
  ]) {
    assert.equal(resolvePeriod({ period: "custom", ...bad }, TODAY).period, "last30");
  }
});

test("range errors", () => {
  assert.equal(rangeError("", TODAY), "incomplete");
  assert.equal(rangeError(TODAY, "2026-12-13"), "order");
  assert.equal(rangeError(TODAY, TODAY), null);
  assert.equal(rangeError("2025-12-14", TODAY), null); // 366 days
  assert.equal(rangeError("2025-12-13", TODAY), "tooLong");
});

test("days", () => {
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(isDay("2026-02-30"), false);
  assert.equal(isDay("2026-02-28"), true);
});
