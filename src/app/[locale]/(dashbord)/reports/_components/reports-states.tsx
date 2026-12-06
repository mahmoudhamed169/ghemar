import { unstable_rethrow } from "next/navigation";
import { CalendarRange, CheckCircle, Clock, DollarSign, FileText, XCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getInvoiceStats } from "@/shared/lib/services/reports/get-invoice-stats";
import StatCard from "@/shared/components/stats/stat-card";
import StatsError from "@/shared/components/stats/stats-error";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { formatAmount } from "./invoice-modal/invoice-data";

interface ReportsStatsProps {
  /** date filter of the page (YYYY-MM-DD), Saudi days */
  from?: string;
  to?: string;
}

// a picked day is a Saudi calendar day: show it as such
function formatDay(day?: string | null) {
  if (!day) return null;
  return formatRiyadhDate(`${day}T12:00:00+03:00`, "ar-SA");
}

export default async function ReportsStats({ from, to }: ReportsStatsProps) {
  const t = await getTranslations("Reports.stats");

  let data: Awaited<ReturnType<typeof getInvoiceStats>>["data"];
  try {
    ({ data } = await getInvoiceStats({ fromDate: from, toDate: to }));
  } catch (error) {
    unstable_rethrow(error);
    return <StatsError />;
  }

  const period = data.period;
  const periodLabel = period
    ? [
        period.fromDate ? `${t("from")} ${formatDay(period.fromDate)}` : null,
        `${t("to")} ${period.toDate ? formatDay(period.toDate) : t("today")}`,
      ]
        .filter(Boolean)
        .join(" ")
    : null;

  const deferred = data.deferredUnpaid ?? { count: 0, amount: 0 };

  // five cards: the shared StatsRow fits four
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      <StatCard
        title={t("totalRevenue")}
        caption={t("sinceStart")}
        value={`${formatAmount(data.totalRevenue)} ${t("currency")}`}
        icon={DollarSign}
        iconBg="bg-violet-100"
        iconColor="text-violet-500"
      />
      {period ? (
        <div className="rounded-xl ring-2 ring-[#0C6175]/30">
          <StatCard
            title={t("periodRevenue")}
            caption={`${periodLabel} · ${t("periodInvoices", {
              paid: period.paidInvoices,
              total: period.invoices,
            })}`}
            value={`${formatAmount(period.revenue)} ${t("currency")}`}
            icon={CalendarRange}
            iconBg="bg-teal-50"
            iconColor="text-[#0C6175]"
          />
        </div>
      ) : (
        <StatCard
          title={t("invoicesThisMonth")}
          value={String(data.invoicesThisMonth)}
          icon={FileText}
          iconBg="bg-blue-100"
          iconColor="text-blue-500"
        />
      )}
      <StatCard
        title={t("paidInvoices")}
        value={String(data.paidInvoices)}
        icon={CheckCircle}
        iconBg="bg-emerald-100"
        iconColor="text-emerald-500"
      />
      <StatCard
        title={t("unpaidInvoices")}
        value={String(data.unpaidInvoices)}
        icon={XCircle}
        iconBg="bg-red-100"
        iconColor="text-red-500"
      />
      <StatCard
        title={t("deferredUnpaid")}
        caption={t("deferredUnpaidCount", { count: deferred.count })}
        value={`${formatAmount(deferred.amount)} ${t("currency")}`}
        icon={Clock}
        iconBg="bg-amber-100"
        iconColor="text-amber-600"
      />
    </div>
  );
}
