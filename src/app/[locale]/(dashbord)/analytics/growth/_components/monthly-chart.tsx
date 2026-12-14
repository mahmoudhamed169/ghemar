"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "../../../overview/_components/chart-tooltip";
import { MonthlyGrowth } from "@/shared/lib/types/analytics/growth";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { AXIS_TICK, CHART_COLORS, GRID_COLOR } from "./chart-theme";
import ChartLegend from "./chart-legend";
import { monthLabel } from "./month-label";

const SYNC_ID = "growth-monthly";
const MARGIN = { top: 10, right: 8, left: 8, bottom: 0 };

/**
 * Two plots on the same months: the subscribers' total, and what moved it. The
 * total is ten times bigger than the moves, so each has its own scale instead of
 * two axes over one plot.
 */
export default function MonthlyChart({ monthly }: { monthly: MonthlyGrowth[] }) {
  const t = useTranslations("Growth.growth");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const number = (value: number) => formatNumber(value, locale);

  const data = monthly.map((m) => ({
    label: monthLabel(m.month, locale),
    subscribersEnd: m.subscribersEnd,
    newSubscribers: m.newSubscribers,
    returned: m.returned,
    // under the zero line
    stopped: -m.stopped,
  }));

  const xAxis = (hidden: boolean) => (
    <XAxis
      dataKey="label"
      hide={hidden}
      // a line starts at the edge by default: this puts its dots over the bars
      scale="band"
      tick={AXIS_TICK}
      axisLine={false}
      tickLine={false}
      reversed={isRtl}
      interval="preserveStartEnd"
      minTickGap={8}
    />
  );
  const yAxis = (domain?: [string, string]) => (
    <YAxis
      orientation={isRtl ? "right" : "left"}
      tick={AXIS_TICK}
      axisLine={false}
      tickLine={false}
      allowDecimals={false}
      domain={domain}
      tickFormatter={number}
      width={48}
    />
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-gray-700">{t("chartSubscribers")}</p>
        <div dir="ltr">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data} margin={MARGIN} syncId={SYNC_ID}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              {xAxis(true)}
              {yAxis(["auto", "auto"])}
              <Tooltip
                content={(props) => (
                  <div dir={isRtl ? "rtl" : "ltr"}>
                    <ChartTooltip
                      active={props.active}
                      label={props.label as string}
                      payload={props.payload as never}
                      rows={[
                        {
                          dataKey: "subscribersEnd",
                          label: t("subscribersEnd"),
                          color: CHART_COLORS.subscribers,
                          format: number,
                        },
                      ]}
                    />
                  </div>
                )}
              />
              <Line
                dataKey="subscribersEnd"
                stroke={CHART_COLORS.subscribers}
                strokeWidth={2}
                dot={{ r: 4, fill: CHART_COLORS.subscribers, stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-gray-700">{t("chartMoves")}</p>
          <ChartLegend
            items={[
              { label: t("newSubscribers"), color: CHART_COLORS.newSubscribers },
              { label: t("returned"), color: CHART_COLORS.returned },
              { label: t("stopped"), color: CHART_COLORS.stopped },
            ]}
          />
        </div>
        <div dir="ltr">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={MARGIN} syncId={SYNC_ID} stackOffset="sign">
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              {xAxis(false)}
              {yAxis()}
              <ReferenceLine y={0} stroke="#9ca3af" />
              <Tooltip
                cursor={{ fill: "#0C61750D" }}
                content={(props) => (
                  <div dir={isRtl ? "rtl" : "ltr"}>
                    <ChartTooltip
                      active={props.active}
                      label={props.label as string}
                      payload={props.payload as never}
                      rows={[
                        { dataKey: "newSubscribers", label: t("newSubscribers"), color: CHART_COLORS.newSubscribers, format: number },
                        { dataKey: "returned", label: t("returned"), color: CHART_COLORS.returned, format: number },
                        { dataKey: "stopped", label: t("stopped"), color: CHART_COLORS.stopped, format: (v) => number(Math.abs(v)) },
                      ]}
                    />
                  </div>
                )}
              />
              <Bar dataKey="newSubscribers" stackId="moves" fill={CHART_COLORS.newSubscribers} stroke="#fff" strokeWidth={1} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="returned" stackId="moves" fill={CHART_COLORS.returned} stroke="#fff" strokeWidth={1} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="stopped" stackId="moves" fill={CHART_COLORS.stopped} stroke="#fff" strokeWidth={1} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
