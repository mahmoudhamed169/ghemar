"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "../../../overview/_components/chart-tooltip";
import { DailySnapshot } from "@/shared/lib/types/analytics/growth";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { AXIS_TICK, CHART_COLORS, GRID_COLOR } from "./chart-theme";
import ChartLegend from "./chart-legend";

export default function DailyChart({ days }: { days: DailySnapshot[] }) {
  const t = useTranslations("Growth.daily");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const number = (value: number) => formatNumber(value, locale);

  const data = days.map(({ day, states, unusedBags }) => ({
    label:
      formatRiyadhDate(`${day}T12:00:00+03:00`, locale, {
        day: "numeric",
        month: "short",
        calendar: "gregory",
      }) ?? day,
    current: states.current,
    unusedBags,
  }));
  const series = [
    { dataKey: "current", label: t("current"), color: CHART_COLORS.current },
    { dataKey: "unusedBags", label: t("unusedBags"), color: CHART_COLORS.bags },
  ];
  // one or two days would be an invisible line without their points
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
