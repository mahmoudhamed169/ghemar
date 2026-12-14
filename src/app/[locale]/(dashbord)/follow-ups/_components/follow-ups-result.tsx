"use client";

import { useLocale, useTranslations } from "next-intl";
import { Trophy } from "lucide-react";
import { useFollowUpStats } from "@/shared/lib/hooks/follow-ups/use-follow-ups";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import { LoadError } from "../../analytics/_components/analytics-filters";

/** what the team's calls led to, over the last 30 days */
export default function FollowUpsResult({ scope }: { scope: { branchId?: string } }) {
  const t = useTranslations("FollowUps.stats");
  const locale = useLocale();
  const { data: stats, isError, error, refetch } = useFollowUpStats(scope);
  const number = (value: number) => formatNumber(value, locale);

  if (isError) return <LoadError message={error.message} onRetry={() => refetch()} />;
  if (!stats) return <div className="h-14 rounded-2xl bg-gray-100 animate-pulse" />;

  return (
    <div className="rounded-2xl bg-[#0C6175]/5 border border-[#0C6175]/15 px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <Trophy size={18} className="text-[#0C6175] shrink-0" />
      <span className="font-semibold">
        {stats.contacted
          ? t("summary", {
              contacted: number(stats.contacted),
              subscribed: number(stats.subscribed),
              percent: formatPercent(stats.subscribedPercent, locale),
            })
          : t("none")}
      </span>
      {stats.contacted > 0 && (
        <span className="text-gray-600">
          {t("details", {
            ordered: number(stats.ordered),
            notInterested: number(stats.notInterested),
          })}
        </span>
      )}
      <span className="text-xs text-gray-500 sm:ms-auto">{t("period")}</span>
    </div>
  );
}
