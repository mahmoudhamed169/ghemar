"use client";

import { useLocale } from "next-intl";
import { PunctualityStats } from "@/shared/lib/types/analytics/analytics";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { lateRateTone } from "@/shared/lib/utils/tracking-math";

const TONE_STYLES = {
  good: "bg-green-100 text-green-800",
  warn: "bg-amber-100 text-amber-800",
  bad: "bg-red-100 text-red-800",
} as const;

/** the late rate as a coloured pill: green under 10%, amber up to 25%, red above */
export function LateRatePill({ stats, className = "" }: { stats: PunctualityStats; className?: string }) {
  const locale = useLocale();
  if (!stats.total) return <span className="text-gray-300">—</span>;
  return (
    <span
      className={`inline-block min-w-14 px-2 py-0.5 rounded-full text-xs font-bold tabular-nums text-center ${TONE_STYLES[lateRateTone(stats.lateRate)]} ${className}`}
    >
      {formatNumber(stats.lateRate, locale, 1)}%
    </span>
  );
}

/** "12 · 3 late · 25%" for one kind of task */
export function StatsCell({ stats, lateLabel }: { stats: PunctualityStats; lateLabel: string }) {
  const locale = useLocale();
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-sm tabular-nums">
        <b>{formatNumber(stats.total, locale)}</b>
        {stats.late > 0 && (
          <span className="text-red-700">
            {" "}
            · {formatNumber(stats.late, locale)} {lateLabel}
          </span>
        )}
      </span>
      <LateRatePill stats={stats} />
    </div>
  );
}
