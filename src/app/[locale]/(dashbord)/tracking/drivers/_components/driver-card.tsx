"use client";

import { useLocale, useTranslations } from "next-intl";
import { AlarmClock, ExternalLink, Phone, Route, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DriverLocation } from "@/shared/lib/types/tracking/tracking";
import { useDeliveryClock } from "@/shared/lib/hooks/orders/use-delivery-clock";
import { formatDuration, formatNumber } from "@/shared/lib/utils/format-duration";
import { driverTone, isMoving, TONE_COLORS } from "./driver-marker";

/** the card opened by a marker (or a row of the list) */
export default function DriverCard({
  driver,
  onClose,
}: {
  driver: DriverLocation;
  onClose: () => void;
}) {
  const t = useTranslations("Tracking.drivers");
  const tStatus = useTranslations("orders.status");
  const tTask = useTranslations("orders.task_types");
  const locale = useLocale();
  const now = useDeliveryClock();

  const tone = driverTone(driver);
  const updatedAt = driver.lastLocation?.recordedAt ?? driver.lastSeenAt;
  const order = driver.currentOrder;

  return (
    <div className="w-[300px] max-w-[calc(100vw-3rem)] bg-white rounded-2xl shadow-xl border border-gray-100 p-4 space-y-3 text-[#000709]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-base truncate">{driver.name}</p>
          <p className="text-sm text-gray-500" dir="ltr">
            {driver.phone}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="p-1 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gray-50 border border-gray-200 font-medium"
        >
          <span className="w-2 h-2 rounded-full" style={{ background: TONE_COLORS[tone] }} />
          {tone === "online" ? t("online") : tone === "stale" ? t("stale") : t("offline")}
        </span>
        {isMoving(driver) && (
          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-medium tabular-nums">
            {t("speed", { value: formatNumber(driver.lastLocation!.speed! * 3.6, locale) })}
          </span>
        )}
      </div>

      <p className="text-sm text-gray-600">
        {updatedAt && now !== null
          ? t("lastUpdate", { time: formatDuration(now - Date.parse(updatedAt), locale) })
          : updatedAt
            ? null
            : t("noUpdate")}
      </p>

      <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-sm">
        <span className="text-gray-600">{t("activeOrders")}</span>
        <span className="flex items-center gap-2 font-bold tabular-nums">
          {formatNumber(driver.activeOrdersCount, locale)}
          {driver.lateOrdersCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-xs">
              {t("lateOrders")}: {formatNumber(driver.lateOrdersCount, locale)}
            </span>
          )}
        </span>
      </div>

      <div
        className={`rounded-xl border px-3 py-2.5 text-sm space-y-1.5 ${
          order?.isLate ? "border-red-300 bg-red-50" : "border-gray-200"
        }`}
      >
        <p className="text-xs text-gray-500">{t("currentOrder")}</p>
        {order ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold" dir="ltr">
                {order.orderNumber}
              </span>
              {order.isLate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-xs font-bold">
                  <AlarmClock size={12} />
                  {t("lateTag")}
                </span>
              )}
            </div>
            <p className={order.isLate ? "text-red-800" : "text-gray-700"}>
              {tStatus(order.status)}
            </p>
            {order.currentTaskType && (
              <p className="text-xs text-gray-500">
                {t("task")}: {tTask(order.currentTaskType)}
              </p>
            )}
            <Link
              href={`/orders?orderId=${encodeURIComponent(order.orderId)}`}
              className="inline-flex items-center gap-1 text-[#0C6175] font-semibold hover:underline"
            >
              <ExternalLink size={14} />
              {t("openOrder")}
            </Link>
          </>
        ) : (
          <p className="text-gray-400">{t("noCurrentOrder")}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`tel:${driver.phone}`}
          className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50"
        >
          <Phone size={16} />
          {t("call")}
        </a>
        <Link
          href={`/tracking/route?driverId=${encodeURIComponent(driver.driverId)}`}
          className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#0C6175] text-white text-sm font-semibold hover:bg-[#0a5163]"
        >
          <Route size={16} />
          {t("todayRoute")}
        </Link>
      </div>
    </div>
  );
}
