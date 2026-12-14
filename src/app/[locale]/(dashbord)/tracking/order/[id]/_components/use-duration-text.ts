"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "@/shared/lib/utils/format-duration";

/** 45 → "45 minutes", 80 → "1 h 20 m" */
export function useDurationText() {
  const t = useTranslations("Tracking.common");
  const locale = useLocale();
  return (minutes: number) =>
    minutes >= 60
      ? t("hoursMinutes", {
          hours: formatNumber(Math.floor(minutes / 60), locale),
          minutes: formatNumber(minutes % 60, locale),
        })
      : t("minutes", { count: formatNumber(minutes, locale) });
}
