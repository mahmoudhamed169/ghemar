"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlarmClock,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  PackageCheck,
  Truck,
} from "lucide-react";
import { useOrderSchedule } from "@/shared/lib/hooks/orders/use-order-schedule";
import { formatRiyadhDate, formatRiyadhTime, formatRiyadhTimeRange } from "@/shared/lib/utils/riyadh-time";
import {
  addDays,
  buildDaySchedule,
  riyadhDayKey,
  riyadhDaysRange,
  slotContains,
  summarizeDays,
} from "@/shared/lib/utils/order-schedule";
import { DriverSelect, LoadError } from "../../analytics/_components/analytics-filters";
import ScheduleCard from "./schedule-card";

const WEEK = 7;

/** noon of a day key, so formatting in Riyadh time lands on that day */
const noonOf = (key: string) => `${key}T12:00:00+03:00`;

export default function ScheduleView() {
  const t = useTranslations("Schedule");
  const locale = useLocale();

  // the clock: what "today" and "now" are, refreshed every minute (null until mounted)
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const today = now === null ? null : riyadhDayKey(now);

  // null = start on today, once the clock is known
  const [pickedWeek, setWeekStart] = useState<string | null>(null);
  const [pickedDay, setSelected] = useState<string | null>(null);
  const [driverId, setDriverId] = useState("");
  const weekStart = pickedWeek ?? today;
  const selected = pickedDay ?? weekStart;

  const range = weekStart ? riyadhDaysRange(weekStart, WEEK) : null;
  const { data, isLoading, isFetching, isError, refetch } = useOrderSchedule({
    from: range?.from ?? "",
    to: range?.to ?? "",
    ...(driverId && { driverId }),
  });
  const days = useMemo(
    () => (weekStart ? Array.from({ length: WEEK }, (_, i) => addDays(weekStart, i)) : []),
    [weekStart],
  );
  const orders = data?.orders;
  const summary = useMemo(() => summarizeDays(orders ?? [], days), [orders, days]);
  const slots = useMemo(
    () => (selected ? buildDaySchedule(orders ?? [], selected) : []),
    [orders, selected],
  );
  const selectedSummary = selected ? summary.get(selected) : undefined;

  const goWeek = (delta: number) => {
    if (!weekStart) return;
    const next = addDays(weekStart, delta * WEEK);
    setWeekStart(next);
    setSelected(next);
  };
  const goToday = () => {
    if (!today) return;
    setWeekStart(today);
    setSelected(today);
  };

  const dayName = (key: string) => {
    const date = formatRiyadhDate(noonOf(key), locale, { weekday: "long", day: "numeric", month: "long" }) ?? key;
    if (key === today) return t("todayWith", { date });
    if (today && key === addDays(today, 1)) return t("tomorrowWith", { date });
    return date;
  };
  const slotLabel = (slot: { start: string; end: string | null }) =>
    (slot.end ? formatRiyadhTimeRange(slot.start, slot.end, locale) : formatRiyadhTime(slot.start, locale)) ?? "";

  if (!weekStart || !selected) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#0C6175]" />
      </div>
    );
  }

  const Prev = locale === "ar" ? ChevronRight : ChevronLeft;
  const Next = locale === "ar" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-4">
      {/* week strip */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goWeek(-1)}
              className="h-11 w-11 grid place-items-center rounded-lg border border-gray-200 hover:bg-gray-50"
              aria-label={t("prevWeek")}
            >
              <Prev className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="h-11 px-4 rounded-lg border border-gray-200 text-sm font-semibold hover:bg-gray-50"
            >
              {t("today")}
            </button>
            <button
              type="button"
              onClick={() => goWeek(1)}
              className="h-11 w-11 grid place-items-center rounded-lg border border-gray-200 hover:bg-gray-50"
              aria-label={t("nextWeek")}
            >
              <Next className="w-5 h-5" />
            </button>
          </div>
          <DriverSelect value={driverId} onChange={setDriverId} />
          {isFetching && <Loader2 className="ms-auto mb-3 animate-spin text-[#0C6175]" />}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {days.map((key) => {
            const s = summary.get(key)!;
            const active = key === selected;
            const past = today !== null && key < today;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(key)}
                className={`rounded-xl border p-2.5 text-start transition-colors ${
                  active
                    ? "bg-[#0C6175] border-[#0C6175] text-white"
                    : `bg-white border-gray-200 hover:bg-gray-50 ${past ? "opacity-70" : ""}`
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold">
                    {formatRiyadhDate(noonOf(key), locale, { weekday: "short" })}
                  </span>
                  {key === today && (
                    <span
                      className={`text-[10px] px-1.5 rounded-full font-bold ${active ? "bg-white text-[#0C6175]" : "bg-[#0C6175] text-white"}`}
                    >
                      {t("today")}
                    </span>
                  )}
                </div>
                <p className={`text-xs ${active ? "text-white/80" : "text-gray-500"}`}>
                  {formatRiyadhDate(noonOf(key), locale, { day: "numeric", month: "short" })}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-xs font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-0.5" title={t("pickups")}>
                    <Truck className="w-3.5 h-3.5" />
                    {s.pickups}
                  </span>
                  <span className="inline-flex items-center gap-0.5" title={t("deliveries")}>
                    <PackageCheck className="w-3.5 h-3.5" />
                    {s.deliveries}
                  </span>
                  {s.late > 0 && (
                    <span
                      className={`inline-flex items-center gap-0.5 ${active ? "text-red-200" : "text-red-600"}`}
                      title={t("lateCount", { count: s.late })}
                    >
                      <AlarmClock className="w-3.5 h-3.5" />
                      {s.late}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {isError && <LoadError onRetry={() => refetch()} />}

      {data?.openOnly && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 inline-flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0" />
          {t("openOnly")}
        </p>
      )}

      {/* open pickups with no time yet: they need one */}
      {!!data?.unscheduled.length && (
        <section className="bg-amber-50/60 rounded-2xl border border-amber-200 p-4 space-y-3">
          <h2 className="font-bold text-amber-800 inline-flex items-center gap-2">
            <CalendarX2 className="w-5 h-5" />
            {t("unscheduled", { count: data.unscheduled.length })}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data.unscheduled.map((o) => (
              <ScheduleCard key={o._id} order={o} kind="pickup" />
            ))}
          </div>
        </section>
      )}

      {/* the selected day */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">{dayName(selected)}</h2>
          {selectedSummary && (
            <p className="text-sm text-gray-500">
              {t("daySummary", {
                pickups: selectedSummary.pickups,
                deliveries: selectedSummary.deliveries,
                open: selectedSummary.open,
              })}
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-[#0C6175]" />
          </div>
        ) : !slots.length ? (
          <p className="text-center text-gray-400 py-12">{t("emptyDay")}</p>
        ) : (
          <div className="space-y-3">
            <div className="hidden md:grid grid-cols-[8rem_1fr_1fr] gap-3 text-sm font-semibold text-[#6A7282] px-1">
              <span>{t("time")}</span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                {t("pickups")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="w-4 h-4" />
                {t("deliveries")}
              </span>
            </div>
            {slots.map((slot) => {
              const current = now !== null && slotContains(slot, now);
              return (
                <div
                  key={slot.key}
                  className={`grid md:grid-cols-[8rem_1fr_1fr] gap-3 rounded-xl p-2 ${
                    current ? "ring-2 ring-red-400 bg-red-50/30" : "bg-gray-50/70"
                  }`}
                >
                  <div className="flex md:flex-col items-center md:items-start gap-2 pt-1">
                    <span className="text-sm font-bold text-[#0C6175] whitespace-nowrap" dir="auto">
                      {slotLabel(slot)}
                    </span>
                    {current && (
                      <span className="text-[11px] bg-red-500 text-white px-2 rounded-full font-bold">{t("now")}</span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="md:hidden text-xs font-semibold text-gray-500">{t("pickups")}</p>
                    {slot.pickups.length ? (
                      slot.pickups.map((o) => <ScheduleCard key={o._id} order={o} kind="pickup" />)
                    ) : (
                      <p className="text-xs text-gray-300 py-2">—</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="md:hidden text-xs font-semibold text-gray-500">{t("deliveries")}</p>
                    {slot.deliveries.length ? (
                      slot.deliveries.map((o) => <ScheduleCard key={o._id} order={o} kind="delivery" />)
                    ) : (
                      <p className="text-xs text-gray-300 py-2">—</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
