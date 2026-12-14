"use client";

import { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/i18n/navigation";
import { OrderRouteLeg } from "@/shared/lib/types/tracking/tracking";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate, formatRiyadhDateTime, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { isDashed, PHASE_COLORS } from "./leg-style";
import { useDurationText } from "./use-duration-text";

/** one trip: who drove it, how far, how long and when, with a checkbox that draws it on the map */
export default function LegCard({
  leg,
  retentionDays,
  shown,
  onToggle,
}: {
  leg: OrderRouteLeg;
  retentionDays: number;
  shown: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("Tracking.order");
  const tc = useTranslations("Tracking.common");
  const locale = useLocale();
  const durationText = useDurationText();

  const day = formatRiyadhDate(leg.from, locale);
  // a trip past midnight shows both days
  const until = leg.inProgress
    ? t("now")
    : formatRiyadhDate(leg.to, locale) === day
      ? formatRiyadhTime(leg.to, locale)
      : formatRiyadhDateTime(leg.to, locale);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2.5 text-sm">
      <label className="flex items-center gap-3 cursor-pointer">
        <Checkbox
          checked={shown && !leg.unavailableReason}
          disabled={!!leg.unavailableReason}
          onCheckedChange={onToggle}
        />
        <span
          className="w-6 shrink-0"
          style={{
            borderTop: `3px ${isDashed(leg.key) ? "dashed" : "solid"} ${PHASE_COLORS[leg.phase]}`,
          }}
        />
        <span className="font-bold">{t(`legs.${leg.key}`)}</span>
        {leg.inProgress && (
          <span className="ms-auto rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            {t("inProgress")}
          </span>
        )}
      </label>

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        <Row label={t("driver")}>
          {leg.driver.name ?? "—"}
          {leg.driver.phone && (
            <a
              href={`tel:${leg.driver.phone}`}
              dir="ltr"
              className="mx-2 inline-block text-gray-500 hover:text-[#0C6175] hover:underline"
            >
              {leg.driver.phone}
            </a>
          )}
        </Row>
        <Row label={t("time")}>
          {day} · {formatRiyadhTime(leg.from, locale)} – {until}
        </Row>
        <Row label={t("duration")}>{durationText(leg.durationMinutes)}</Row>
        {!leg.unavailableReason && (
          <Row label={t("distance")}>
            {tc("km", { value: formatNumber(leg.distanceKm, locale, 2) })}
          </Row>
        )}
      </dl>

      {leg.unavailableReason && (
        <p className="rounded-lg bg-gray-100 px-3 py-2 text-xs text-gray-700">
          {leg.unavailableReason === "expired"
            ? t("expired", { days: formatNumber(retentionDays, locale) })
            : t("no_points")}
        </p>
      )}
      {leg.approximate && <p className="text-xs text-amber-700">{t("approximate")}</p>}
      {leg.truncated && <p className="text-xs text-amber-700">{t("truncated")}</p>}
      {leg.sharedWith.length > 0 && (
        <p className="text-xs text-gray-600 flex flex-wrap gap-x-2 gap-y-1">
          {t("sharedWith")}
          {leg.sharedWith.map((order) => (
            <Link
              key={order.orderId}
              href={`/tracking/order/${encodeURIComponent(order.orderId)}`}
              dir="ltr"
              className="font-semibold text-[#0C6175] hover:underline"
            >
              {order.orderNumber}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </>
  );
}
