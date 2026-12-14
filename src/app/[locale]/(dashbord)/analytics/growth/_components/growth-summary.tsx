"use client";

import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useGrowth } from "@/shared/lib/hooks/analytics/use-growth";
import { AnalyticsScope, DayRange, GrowthFigures, MonthlyGrowth } from "@/shared/lib/types/analytics/growth";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import Figure from "./figure";
import { monthLabel } from "./month-label";
import Section from "./section";

const MonthlyChart = dynamic(() => import("./monthly-chart"), {
  ssr: false,
  loading: () => <div className="h-[480px] rounded-xl bg-gray-50 animate-pulse" />,
});

export default function GrowthSummary({ scope, range }: { scope: AnalyticsScope; range: DayRange }) {
  const t = useTranslations("Growth.growth");
  const locale = useLocale();
  const query = useGrowth({ ...scope, ...range, months: 12 });
  const growth = query.data?.data;
  const number = (value: number) => formatNumber(value, locale);
  const percent = (value: number | null) => formatPercent(value, locale);
  const date = (value: string) => formatRiyadhDate(value, locale) ?? "";

  return (
    <Section
      title={t("title")}
      note={
        growth &&
        t("comparison", {
          from: date(growth.period.from),
          to: date(growth.period.to),
          previousFrom: date(growth.previous.from),
          previousTo: date(growth.previous.to),
        })
      }
      query={query}
      hasData={!!growth}
    >
      {growth && (
        <div className="space-y-6">
          <Equation figures={growth.period} />

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            <Figure
              label={t("growthRate")}
              value={percent(growth.period.growthPercent)}
              hint={t("previously", { value: percent(growth.previous.growthPercent) })}
            />
            <Figure
              label={t("churnRate")}
              value={percent(growth.period.churnPercent)}
              hint={t("previously", { value: percent(growth.previous.churnPercent) })}
            />
            <Figure
              label={t("renewals")}
              value={number(growth.period.renewals)}
              hint={
                <>
                  {t("previously", { value: number(growth.previous.renewals) })}
                  <span className="block">{t("renewalsHint")}</span>
                </>
              }
            />
            <Figure
              label={t("revenue")}
              value={t("money", { value: formatNumber(growth.period.revenue, locale, 2) })}
              hint={
                <>
                  {t("previously", {
                    value: t("money", { value: formatNumber(growth.previous.revenue, locale, 2) }),
                  })}
                  <span className="block">{t("revenueHint")}</span>
                </>
              }
            />
            <Figure
              label={t("newClients")}
              value={number(growth.period.newClients)}
              hint={t("previously", { value: number(growth.previous.newClients) })}
            />
            <Figure
              label={t("registrations")}
              value={number(growth.period.registrations)}
              hint={t("previously", { value: number(growth.previous.registrations) })}
            />
          </div>

          <div className="space-y-3">
            <h3 className="font-bold flex items-center gap-1.5">
              {t("monthlyTitle")}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title={t("monthlyHint")}
                    aria-label={t("monthlyHint")}
                    className="p-1 text-gray-400 hover:text-[#0C6175]"
                  >
                    <Info size={16} />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="text-xs">{t("monthlyHint")}</PopoverContent>
              </Popover>
            </h3>
            <MonthlyChart monthly={growth.monthly} />
            <details className="text-sm">
              <summary className="cursor-pointer text-[#0C6175] font-semibold">{t("showTable")}</summary>
              <MonthlyTable monthly={growth.monthly} />
            </details>
          </div>
        </div>
      )}
    </Section>
  );
}

/** start + new + returned − stopped = end */
function Equation({ figures }: { figures: GrowthFigures }) {
  const t = useTranslations("Growth.growth");
  const locale = useLocale();
  const terms = [
    { sign: "", label: t("subscribersStart"), value: figures.subscribersStart, tone: "bg-gray-50" },
    { sign: "+", label: t("newSubscribers"), value: figures.newSubscribers, tone: "bg-blue-50" },
    { sign: "+", label: t("returned"), value: figures.returned, tone: "bg-teal-50" },
    { sign: "−", label: t("stopped"), value: figures.stopped, tone: "bg-orange-50" },
    { sign: "=", label: t("subscribersEnd"), value: figures.subscribersEnd, tone: "bg-[#0C6175]/10" },
  ];

  return (
    <div className="flex flex-col md:flex-row md:items-stretch gap-2">
      {terms.map(({ sign, label, value, tone }) => (
        <div key={label} className="flex items-center gap-2 md:flex-1 min-w-0">
          <span className="w-5 shrink-0 text-center text-xl font-bold text-gray-500 md:empty:hidden">{sign}</span>
          <div
            className={`flex-1 h-full rounded-xl px-3 py-2.5 flex md:flex-col items-center justify-between md:justify-center gap-1 ${tone}`}
          >
            <span className="text-xs text-gray-600 md:text-center">{label}</span>
            <span className="text-xl font-bold tabular-nums">{formatNumber(value, locale)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const MONTH_COLUMNS = [
  "subscribersStart",
  "newSubscribers",
  "returned",
  "stopped",
  "subscribersEnd",
  "renewals",
  "newClients",
  "registrations",
] as const;

function MonthlyTable({ monthly }: { monthly: MonthlyGrowth[] }) {
  const t = useTranslations("Growth.growth");
  const locale = useLocale();
  const head = "text-center font-semibold text-[#6A7282]";
  return (
    <Table className="min-w-[980px] mt-2">
      <TableHeader>
        <TableRow>
          <TableHead className="text-start font-semibold text-[#6A7282]">{t("month")}</TableHead>
          {MONTH_COLUMNS.map((column) => (
            <TableHead key={column} className={head}>{t(column)}</TableHead>
          ))}
          <TableHead className={head}>{t("revenue")}</TableHead>
          <TableHead className={head}>{t("growthRate")}</TableHead>
          <TableHead className={head}>{t("churnRate")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...monthly].reverse().map((row) => (
          <TableRow key={row.month} className="tabular-nums">
            <TableCell className="font-medium whitespace-nowrap">{monthLabel(row.month, locale)}</TableCell>
            {MONTH_COLUMNS.map((column) => (
              <TableCell key={column} className="text-center">{formatNumber(row[column], locale)}</TableCell>
            ))}
            <TableCell className="text-center whitespace-nowrap">
              {t("money", { value: formatNumber(row.revenue, locale, 2) })}
            </TableCell>
            <TableCell className="text-center">{formatPercent(row.growthPercent, locale)}</TableCell>
            <TableCell className="text-center">{formatPercent(row.churnPercent, locale)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
