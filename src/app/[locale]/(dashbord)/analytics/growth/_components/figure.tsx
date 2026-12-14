"use client";

import { ReactNode } from "react";
import { useLocale } from "next-intl";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatPercent } from "@/shared/lib/utils/format-duration";

/** one number of a report. `change` is a percent against the period before; null = nothing to compare with */
export default function Figure({
  label,
  value,
  hint,
  change,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  change?: number | null;
}) {
  const locale = useLocale();
  const Icon = !change ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  const tone = !change
    ? "bg-gray-100 text-gray-600"
    : change > 0
      ? "bg-green-50 text-green-700"
      : "bg-red-50 text-red-700";

  return (
    <div className="rounded-xl border border-gray-200 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="flex items-center gap-2 mt-1">
        <span className="text-xl font-bold tabular-nums">{value}</span>
        {change !== undefined && (
          <span className={`inline-flex items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-xs font-semibold tabular-nums ${tone}`}>
            {change !== null && <Icon size={14} />}
            {formatPercent(change, locale, true)}
          </span>
        )}
      </p>
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}
