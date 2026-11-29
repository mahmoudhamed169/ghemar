"use client";

import { EyeOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatRiyadhDateTime } from "@/shared/lib/utils/riyadh-time";

const HOUR_MS = 60 * 60 * 1000;

interface Props {
  hiddenFromDriver?: boolean;
  /** the booked pickup window's start (ISO) */
  slotStart?: string;
  className?: string;
}

// a booked pickup stays hidden from the driver until 1 hour before its window
export default function DriverVisibilityBadge({ hiddenFromDriver, slotStart, className = "" }: Props) {
  const t = useTranslations("orders.driver_visibility");
  const locale = useLocale();
  if (!hiddenFromDriver) return null;

  const start = slotStart ? new Date(slotStart).getTime() : NaN;
  const appearsAt = isNaN(start)
    ? null
    : formatRiyadhDateTime(start - HOUR_MS, locale, { day: "numeric", month: "short" });

  return (
    <span
      className={`inline-flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 ${className}`}
    >
      <EyeOff className="w-3 h-3 shrink-0" />
      <span>{t("hidden")}</span>
      {appearsAt && (
        <span className="text-gray-400">· {t("appears_at", { time: appearsAt })}</span>
      )}
    </span>
  );
}
