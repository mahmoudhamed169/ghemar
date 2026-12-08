"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Clock3, Loader2 } from "lucide-react";
import { useDriverPunctuality } from "@/shared/lib/hooks/analytics/use-analytics";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { lastDaysRange } from "@/shared/lib/utils/tracking-math";
import { LateRatePill } from "./late-rate";

/** "Punctuality" card on a driver's page: the same numbers, last 30 days */
export default function PunctualityCard({ driverId }: { driverId: string }) {
  const t = useTranslations("Analytics.punctuality");
  const locale = useLocale();
  const [range] = useState(() => lastDaysRange(30));
  const { data, isLoading, isError } = useDriverPunctuality({ ...range, driverId });
  const stats = data?.data.drivers.find((d) => d.driverId === driverId);

  const blocks = stats
    ? ([
        ["pickups", stats.pickups],
        ["deliveries", stats.deliveries],
        ["overall", stats.overall],
      ] as const)
    : [];

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-lg font-bold inline-flex items-center gap-2">
          <Clock3 size={18} className="text-[#0C6175]" />
          {t("cardTitle")}
        </h2>
        <span className="text-xs text-gray-500">{t("cardPeriod")}</span>
      </div>

      {isLoading ? (
        <Loader2 className="animate-spin text-gray-400" />
      ) : isError ? null : !stats || !stats.overall.total ? (
        <p className="text-sm text-gray-400">{t("cardEmpty")}</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {blocks.map(([key, s]) => (
            <div key={key} className="rounded-xl bg-gray-50 p-3 space-y-1.5">
              <p className="text-xs text-gray-500">{t(key)}</p>
              <LateRatePill stats={s} className="text-sm" />
              <p className="text-xs text-gray-600 tabular-nums">
                {t("lateOf", { late: formatNumber(s.late, locale), total: formatNumber(s.total, locale) })}
              </p>
            </div>
          ))}
          <div className="rounded-xl bg-gray-50 p-3 space-y-1.5">
            <p className="text-xs text-gray-500">{t("avgDelay")}</p>
            <p className="text-lg font-bold tabular-nums">
              {stats.overall.late
                ? t("minutes", { count: formatNumber(stats.overall.avgDelayMinutes, locale) })
                : "—"}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
