"use client";

import { useTranslations } from "next-intl";
import { Ban, CheckCircle2, ExternalLink, MapPin, Package, UserRound, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import ClientName from "@/shared/components/client-name";
import { ScheduleOrder } from "@/shared/lib/types/orders/schedule";
import { deliversElsewhere } from "@/shared/lib/utils/order-location";
import { isTaskLate, ScheduleKind, taskState } from "@/shared/lib/utils/order-schedule";
import OrderStatusBadge from "../../orders/_components/order-status-badge";
import OrderClientNote from "../../orders/_components/order-client-note";
import OrderDistrict from "../../orders/_components/order-district";
import { LateBadge } from "../../orders/_components/order-delivery-state";

const EDGE = {
  open: "border-s-[#0C6175]",
  late: "border-s-red-500 bg-red-50/40",
  done: "border-s-emerald-500 opacity-70",
  cancelled: "border-s-gray-300 opacity-60",
} as const;

/** One pickup or delivery on the schedule. */
export default function ScheduleCard({ order, kind }: { order: ScheduleOrder; kind: ScheduleKind }) {
  const t = useTranslations("Schedule");
  const state = taskState(order, kind);
  const late = isTaskLate(order, kind);
  const area =
    kind === "pickup"
      ? order.pickup?.address?.area
      : order.delivery?.address?.area || order.pickup?.address?.area;
  // the schedule only has the pickup's point: a delivery to another address keeps its written district
  const location =
    kind === "delivery" && deliversElsewhere(order.pickup?.address, order.delivery?.address)
      ? null
      : order.pickupLocation;

  return (
    <div
      className={`rounded-xl border border-gray-200 border-s-4 bg-white p-3 space-y-2 shadow-xs ${EDGE[late ? "late" : state]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex flex-col items-start gap-0.5">
          <ClientName
            client={order.client}
            align="start"
            className={state === "cancelled" ? "line-through" : undefined}
            primaryClassName="text-sm font-semibold text-[#000709]"
          />
          <Link
            href={`/orders?orderId=${order._id}`}
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-[#0C6175] hover:underline"
            title={t("openOrder")}
          >
            <span dir="ltr">{order.orderNumber}</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
        {state === "done" && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            {t(kind === "pickup" ? "pickedUp" : "delivered")}
          </span>
        )}
        {state === "cancelled" && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 shrink-0">
            <Ban className="w-4 h-4" />
            {t("cancelled")}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
        {location ? (
          <OrderDistrict
            location={location}
            written={order.pickup?.address?.area}
            align="start"
            className="max-w-full"
            primaryClassName="text-sm"
          />
        ) : (
          area && (
            <span className="inline-flex items-center gap-1 text-gray-500">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              {area}
            </span>
          )
        )}
        {order.driver?.name ? (
          <span className="inline-flex items-center gap-1">
            <UserRound className="w-3.5 h-3.5 text-gray-400" />
            {order.driver.name}
          </span>
        ) : (
          state === "open" && (
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <UserRound className="w-3.5 h-3.5" />
              {t("noDriver")}
            </span>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {state === "open" && <OrderStatusBadge status={order.status} />}
        {order.isExpressWash && (
          <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-bold">
            <Zap className="w-3.5 h-3.5" />
            {t("express")}
          </span>
        )}
        {order.bagCount > 0 && (
          <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full font-semibold">
            <Package className="w-3.5 h-3.5" />
            {t("bags", { count: order.bagCount })}
          </span>
        )}
        <OrderClientNote order={order} />
        {late && <LateBadge order={order} />}
      </div>
    </div>
  );
}
