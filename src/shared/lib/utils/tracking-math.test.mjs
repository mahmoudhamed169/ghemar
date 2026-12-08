// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  riyadhToday,
  riyadhDayRange,
  lastDaysRange,
  positionAt,
  lateRateTone,
  choroplethColor,
  CHOROPLETH_COLORS,
  circleRadius,
  minutesSince,
} from "./tracking-math.ts";

test("a Riyadh day runs from 21:00 UTC the day before", () => {
  assert.deepEqual(riyadhDayRange("2026-12-08"), {
    from: "2026-12-07T21:00:00.000Z",
    to: "2026-12-08T20:59:59.999Z",
  });
  assert.equal(riyadhDayRange("8/12/2026"), null);
});

test("today is the Riyadh day, not the UTC one", () => {
  // 22:30 UTC on the 8th is already the 9th in Riyadh
  assert.equal(riyadhToday(Date.parse("2026-12-08T22:30:00Z")), "2026-12-09");
  assert.equal(riyadhToday(Date.parse("2026-12-08T20:30:00Z")), "2026-12-08");
});

test("last 7 days start at midnight Riyadh six days ago", () => {
  const now = Date.parse("2026-12-08T15:13:35.207Z");
  assert.deepEqual(lastDaysRange(7, now), {
    from: "2026-12-01T21:00:00.000Z",
    to: "2026-12-08T15:13:35.207Z",
  });
});

test("position is interpolated between two points", () => {
  const points = [
    { lat: 24, lng: 46, recordedAt: "2026-12-08T14:00:00Z" },
    { lat: 25, lng: 47, recordedAt: "2026-12-08T14:10:00Z" },
  ];
  assert.deepEqual(positionAt(points, Date.parse("2026-12-08T14:05:00Z")), { lat: 24.5, lng: 46.5 });
  assert.deepEqual(positionAt(points, Date.parse("2026-12-08T13:00:00Z")), { lat: 24, lng: 46 });
  assert.deepEqual(positionAt(points, Date.parse("2026-12-08T15:00:00Z")), { lat: 25, lng: 47 });
  assert.equal(positionAt([], 0), null);
});

test("late rate bands", () => {
  assert.equal(lateRateTone(0), "good");
  assert.equal(lateRateTone(9.9), "good");
  assert.equal(lateRateTone(10), "warn");
  assert.equal(lateRateTone(25), "warn");
  assert.equal(lateRateTone(25.1), "bad");
  assert.equal(lateRateTone(100), "bad");
});

test("choropleth: zero is lightest, the maximum darkest", () => {
  assert.equal(choroplethColor(0, 10), CHOROPLETH_COLORS[0]);
  assert.equal(choroplethColor(10, 10), CHOROPLETH_COLORS.at(-1));
  assert.notEqual(choroplethColor(1, 10), CHOROPLETH_COLORS[0]);
});

test("minutes since lateSince", () => {
  const now = Date.parse("2026-12-08T15:35:00Z");
  assert.equal(minutesSince("2026-12-08T15:00:00Z", now), 35);
  assert.equal(minutesSince("2026-12-08T16:00:00Z", now), 0);
  assert.equal(minutesSince(null, now), null);
});

test("district circle radius: 8px to 30px, area follows the count", () => {
  assert.equal(circleRadius(0, 40), 8);
  assert.equal(circleRadius(40, 40), 30);
  assert.equal(circleRadius(10, 40), 19);
  assert.equal(circleRadius(5, 0), 8);
});
