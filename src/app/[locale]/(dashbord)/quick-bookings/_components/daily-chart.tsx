"use client";

import { useLocale, useTranslations } from "next-intl";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTooltip from "../../overview/_components/chart-tooltip";
import ChartLegend from "../../analytics/growth/_components/chart-legend";
import { AXIS_TICK, GRID_COLOR } from "../../analytics/growth/_components/chart-theme";
import { QuickBookingReport } from "@/shared/lib/types/quick-bookings/quick-booking";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { shiftDay } from "@/shared/lib/utils/report-period";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { DayRange } from "./range-filter";

const COLORS = { visits: "#2563EB", leads: "#EA580C" };

export default function DailyChart({
  daily,
  range,
}: {
  daily: QuickBookingReport["daily"];
  range: DayRange;
}) {
  const t = useTranslations("QuickBookings.report");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const number = (value: number) => formatNumber(value, locale);

  // the server leaves out the days without activity: they are zeros
  const byDay = new Map(daily.map((row) => [row.day, row]));
  const data: { label: string; visits: number; leads: number }[] = [];
  for (let day = range.from; day <= range.to; day = shiftDay(day, 1)) {
    const row = byDay.get(day);
    data.push({
      label:
        formatRiyadhDate(`${day}T12:00:00+03:00`, locale, {
          day: "numeric",
          month: "short",
          calendar: "gregory",
        }) ?? day,
      visits: row?.visits ?? 0,
      leads: row?.leads ?? 0,
    });
  }

  const series = [
    { dataKey: "visits", label: t("visits"), color: COLORS.visits },
    { dataKey: "leads", label: t("leads"), color: COLORS.leads },
  ];
  const dots = data.length <= 31;

  return (
    <div className="space-y-2">
      <ChartLegend items={series} />
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis
              dataKey="label"
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              reversed={isRtl}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              orientation={isRtl ? "right" : "left"}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              tickFormatter={number}
              width={48}
            />
            <Tooltip
              content={(props) => (
                <div dir={isRtl ? "rtl" : "ltr"}>
                  <ChartTooltip
                    active={props.active}
                    label={props.label as string}
                    payload={props.payload as never}
                    rows={series.map((s) => ({ ...s, format: number }))}
                  />
                </div>
              )}
            />
            {series.map(({ dataKey, color }) => (
              <Line
                key={dataKey}
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2}
                dot={dots && { r: 4, fill: color, stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
