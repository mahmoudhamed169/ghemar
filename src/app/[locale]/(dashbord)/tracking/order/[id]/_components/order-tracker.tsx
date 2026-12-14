"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Milestone, Timer } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useOrderRoute } from "@/shared/lib/hooks/tracking/use-tracking";
import { OrderLegKey } from "@/shared/lib/types/tracking/tracking";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import LegCard from "./leg-card";
import { PHASE_COLORS } from "./leg-style";
import { useDurationText } from "./use-duration-text";

const OrderRouteMap = dynamic(() => import("./order-route-map"), {
  ssr: false,
  loading: () => <div className="h-full bg-gray-100 animate-pulse" />,
});

export default function OrderTracker({ orderId }: { orderId: string }) {
  const t = useTranslations("Tracking.order");
  const tc = useTranslations("Tracking.common");
  const tStatus = useTranslations("orders.status");
  const locale = useLocale();
  const durationText = useDurationText();
  const { data: route, isLoading, isError, error, refetch } = useOrderRoute(orderId);
  const [hidden, setHidden] = useState<OrderLegKey[]>([]);

  const toggle = (key: OrderLegKey) =>
    setHidden((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]));

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl lg:text-3xl font-bold">
          {t("title")} {route && <span dir="ltr">{route.orderNumber}</span>}
        </h1>
        {route && (
          <span className="rounded-full border border-[#0C6175] bg-teal-50 px-3 py-1 text-xs font-medium text-[#0C6175]">
            {tStatus(route.status)}
          </span>
        )}
        {route?.legs.some((leg) => leg.inProgress) && (
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {t("refreshing")}
          </span>
        )}
        {route && (
          <Link
            href={`/orders?orderId=${encodeURIComponent(route.orderId)}`}
            className="ms-auto text-sm font-semibold text-[#0C6175] hover:underline"
          >
            {t("openOrder")}
          </Link>
        )}
      </header>

      {isError && (
        <div className="bg-white rounded-xl border border-red-100 px-4 py-3 text-sm text-red-700 flex items-center gap-3">
          {error.message || tc("loadError")}
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            {tc("retry")}
          </button>
        </div>
      )}
      {isLoading && (
        <div className="h-[480px] bg-white rounded-2xl border border-gray-100 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#0C6175]" />
        </div>
      )}

      {route && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-4 items-start">
          <div className="space-y-3 min-w-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[420px] sm:h-[560px]">
              <OrderRouteMap route={route} hidden={hidden} />
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-600">
              <li className="flex items-center gap-2">
                <span className="w-5 h-1 rounded" style={{ background: PHASE_COLORS.pickup }} />
                {t("legendPickup")}
              </li>
              <li className="flex items-center gap-2">
                <span className="w-5 h-1 rounded" style={{ background: PHASE_COLORS.delivery }} />
                {t("legendDelivery")}
              </li>
              <li className="flex items-center gap-2">
                <span className="w-5 border-t-2 border-dashed border-gray-500" />
                {t("legendDashed")}
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            {route.legs.length ? (
              <>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <span className="inline-flex items-center gap-2">
                    <Milestone size={18} className="text-[#0C6175]" />
                    <span className="text-gray-500">{t("totalDistance")}</span>
                    <b className="tabular-nums">
                      {tc("km", { value: formatNumber(route.totals.distanceKm, locale, 2) })}
                    </b>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Timer size={18} className="text-[#0C6175]" />
                    <span className="text-gray-500">{t("totalDuration")}</span>
                    <b className="tabular-nums">{durationText(route.totals.durationMinutes)}</b>
                  </span>
                </div>
                {route.legs.map((leg) => (
                  <LegCard
                    key={leg.key}
                    leg={leg}
                    retentionDays={route.retentionDays}
                    shown={!hidden.includes(leg.key)}
                    onToggle={() => toggle(leg.key)}
                  />
                ))}
              </>
            ) : (
              <p className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-10 text-center text-sm text-gray-600">
                {t("noLegs")}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
