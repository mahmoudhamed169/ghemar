"use client";

import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarCheck,
  Eye,
  MessageCircle,
  Percent,
  PhoneCall,
  UserPlus,
  Wallet,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import StatCard from "@/shared/components/stats/stat-card";
import StatsRow from "@/shared/components/stats/stats-row";
import StatsRowSkeleton from "@/shared/components/stats/stats-row-skeleton";
import { useQuickBookingReport } from "@/shared/lib/hooks/quick-bookings/use-quick-bookings";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import Section from "../../analytics/growth/_components/section";
import { LoadError } from "../../analytics/_components/analytics-filters";
import { DayRange } from "./range-filter";
import { sourceLabel } from "./source-label";

const DailyChart = dynamic(() => import("./daily-chart"), {
  ssr: false,
  loading: () => <div className="h-[290px] rounded-xl bg-gray-50 animate-pulse" />,
});

const COLUMNS = ["visits", "leads", "whatsappOpened", "contacted", "booked", "paid", "cancelled"] as const;

export default function ReportSection({ range }: { range: DayRange }) {
  const t = useTranslations("QuickBookings");
  const locale = useLocale();
  const query = useQuickBookingReport(range);
  const report = query.data;
  const number = (value: number) => formatNumber(value, locale);

  if (query.isError && !report) {
    return <LoadError message={query.error.message} onRetry={() => query.refetch()} />;
  }
  if (!report) return <StatsRowSkeleton count={7} />;

  const { totals } = report;
  const cards = [
    { key: "visits", value: number(totals.visits), icon: Eye, color: "text-blue-600", bg: "bg-blue-50" },
    { key: "leads", value: number(totals.leads), icon: UserPlus, color: "text-orange-600", bg: "bg-orange-50" },
    { key: "whatsappOpened", value: number(totals.whatsappOpened), icon: MessageCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
    { key: "contacted", value: number(totals.contacted), icon: PhoneCall, color: "text-sky-600", bg: "bg-sky-50" },
    { key: "booked", value: number(totals.booked), icon: CalendarCheck, color: "text-violet-600", bg: "bg-violet-50" },
    { key: "paid", value: number(totals.paid), icon: Wallet, color: "text-white", bg: "bg-[#0C6175]" },
    {
      key: "conversionRate",
      // null without visits: "—", not 0%
      value: formatPercent(totals.conversionRate, locale),
      icon: Percent,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ] as const;

  return (
    <div className={`space-y-4 ${query.isPlaceholderData ? "opacity-60" : ""}`}>
      <StatsRow>
        {cards.map(({ key, value, icon, color, bg }) => (
          <StatCard
            key={key}
            title={t(`report.${key}`)}
            value={value}
            caption={t(`report.hints.${key}`)}
            icon={icon}
            iconColor={color}
            iconBg={bg}
          />
        ))}
      </StatsRow>

      <Section title={t("report.sourcesTitle")} note={t("report.cumulative")} query={query} hasData>
        {report.sources.length ? (
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start font-semibold text-[#6A7282]">{t("report.source")}</TableHead>
                  {COLUMNS.map((column) => (
                    <TableHead key={column} className="text-center font-semibold text-[#6A7282]">
                      {t(`report.${column}`)}
                    </TableHead>
                  ))}
                  <TableHead className="text-center font-semibold text-[#6A7282]">
                    {t("report.conversionRate")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.sources.map((row) => (
                  <TableRow key={row.source} className="tabular-nums">
                    <TableCell className="font-medium whitespace-nowrap">{sourceLabel(row.source, t)}</TableCell>
                    {COLUMNS.map((column) => (
                      <TableCell key={column} className="text-center">
                        {number(row[column])}
                      </TableCell>
                    ))}
                    <TableCell className="text-center">
                      {formatPercent(row.visits ? (row.leads / row.visits) * 100 : null, locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-gray-500">{t("report.noActivity")}</p>
        )}
      </Section>

      {range.from !== range.to && (
        <Section title={t("report.dailyTitle")} query={query} hasData>
          <DailyChart daily={report.daily} range={range} />
        </Section>
      )}
    </div>
  );
}
