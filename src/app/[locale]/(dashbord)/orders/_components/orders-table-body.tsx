import { Fragment } from "react";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { getTranslations, getLocale } from "next-intl/server";
import { CalendarClock, Package, ShoppingBag } from "lucide-react";
import {
  formatRiyadhDate,
  formatRiyadhTime,
  formatRiyadhTimeRange,
} from "@/shared/lib/utils/riyadh-time";

function formatDate(dateStr: string, locale: string) {
  return formatRiyadhDate(dateStr, locale, { day: "numeric", month: "short" }) ?? dateStr;
}

function formatTime(timeStr: string, locale: string) {
  if (!timeStr) return null;
  // plain "HH:mm" values are already local slot times
  if (/^\d{2}:\d{2}/.test(timeStr)) return timeStr.slice(0, 5);
  return formatRiyadhTime(timeStr, locale) ?? timeStr;
}
import OrderPriorityBadge from "./order-priority-badge";
import OrderStatusBadge from "./order-status-badge";
import OrderStatusChanger from "./order-status-changer";
import OrderActions from "./order-actions";
import { Order } from "@/shared/lib/types/orders/order";
import {
  dayOf as scheduleDayOf,
  riyadhDayKey,
  ScheduleKind,
  sortBySchedule,
  windowOf,
} from "@/shared/lib/utils/order-schedule";
import OrderSortAction from "./order-sort-action";
import DriverVisibilityBadge from "./driver-visibility-badge";
import ClientName from "@/shared/components/client-name";
import OrderClientNote from "./order-client-note";
import OrderDistrict from "./order-district";
import {
  DeliverySlotText,
  DeliveryStateBadge,
  LateBadge,
  OrderDeliveryRow,
  SetDeliveryTimeButton,
  TimeLeftBadge,
} from "./order-delivery-state";
import { OrderStatus } from "@/shared/lib/types/orders/order";

/** the statuses before the driver has the client's bags: a pickup time still ahead */
const PICKUP_PENDING: OrderStatus[] = [
  "pending",
  "confirmed",
  "awaiting_payment",
  "driver_assigned",
  "driver_preparing_bags",
  "driver_on_way_to_customer",
  "driver_on_way_to_pickup",
  "driver_arrived_at_pickup",
];

interface Props {
  orders: Order[];
  /** rows before this page: (page - 1) * pageSize */
  offset: number;
  /** put a "today / tomorrow / date" row before each pickup or delivery day (orders come soonest first) */
  groupByDay?: ScheduleKind;
}

const COLUMNS = 11;

export default async function OrdersTableBody({ orders: pageOrders, offset, groupByDay }: Props) {
  const t = await getTranslations("orders.table");
  const tg = await getTranslations("orders.stages.days");
  const tp = await getTranslations("orders.pickup_time");
  const locale = await getLocale();

  if (!pageOrders.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell
            colSpan={COLUMNS}
            className="text-center text-gray-400 py-12 text-sm"
          >
            {t("no_orders")}
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }

  // grouped by pickup: soonest pickup first. The server sorts by it too (sort=pickupTime);
  // sorting the page again keeps it right on a server that does not know that sort yet
  const orders = groupByDay === "pickup" ? sortBySchedule(pageOrders, "pickup") : pageOrders;

  // pickup/delivery day of each row, and how many rows of this page fall on it
  const dayOf = (order: Order) => (groupByDay ? scheduleDayOf(order, groupByDay) : "none");
  const dayCounts = new Map<string, number>();
  if (groupByDay) {
    for (const o of orders) dayCounts.set(dayOf(o), (dayCounts.get(dayOf(o)) ?? 0) + 1);
  }
  const now = new Date();
  const today = riyadhDayKey(now);
  const tomorrow = riyadhDayKey(new Date(now.getTime() + 24 * 3600 * 1000));
  const dayLabel = (key: string, start?: string) => {
    if (key === "none" || !start)
      return { text: tg(groupByDay === "pickup" ? "noPickupSlot" : "noSlot"), tone: "bg-gray-50 text-gray-500" };
    const date = formatRiyadhDate(start, locale, { weekday: "long", day: "numeric", month: "long" }) ?? key;
    if (key < today) return { text: tg("overdue", { date }), tone: "bg-red-50 text-red-700" };
    if (key === today) return { text: tg("today", { date }), tone: "bg-emerald-50 text-emerald-800" };
    if (key === tomorrow) return { text: tg("tomorrow", { date }), tone: "bg-sky-50 text-sky-800" };
    return { text: date, tone: "bg-gray-50 text-gray-700" };
  };

  return (
    <TableBody>
      {orders.map((order: Order, index: number) => {
        const day = groupByDay ? dayOf(order) : null;
        const startsDay = day !== null && (index === 0 || dayOf(orders[index - 1]) !== day);
        const label = startsDay && groupByDay ? dayLabel(day!, windowOf(order, groupByDay)?.start) : null;
        // what's written in the address: only for old orders without a point
        const writtenDistrict = order.pickup?.address?.area || order.delivery?.address?.area;
        // only what the delivery widgets need crosses to the client
        const deliveryOrder = {
          _id: order._id,
          deliveryState: order.deliveryState,
          chosenDeliverySlot: order.chosenDeliverySlot,
          canSetDeliveryTime: order.canSetDeliveryTime,
          isLate: order.isLate,
          lateSince: order.lateSince,
        };
        return (
        <Fragment key={order._id}>
        {label && (
          <TableRow className="hover:bg-transparent border-b-0">
            <TableCell colSpan={COLUMNS} className={`py-2 px-4 ${label.tone}`}>
              <span className="flex items-center gap-2 text-sm font-semibold">
                <CalendarClock className="w-4 h-4" />
                {label.text}
                <span className="text-xs font-normal opacity-70">
                  · {tg("count", { count: dayCounts.get(day!) ?? 0 })}
                </span>
              </span>
            </TableCell>
          </TableRow>
        )}
        <OrderDeliveryRow order={deliveryOrder}>
          <TableCell className="text-center text-sm text-gray-500">
            {offset + index + 1}
          </TableCell>

          <TableCell className="text-center font-medium text-sm">
            <div className="flex flex-col items-center gap-1">
              <ClientName
                client={order.client}
                fallback={t("no_value")}
                className="max-w-44"
                primaryClassName="text-sm font-semibold text-[#000709]"
              />
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-xs text-gray-500" dir="ltr">
                  {order.orderNumber}
                </span>
                {order.hasBagsDifference && (
                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-bold shrink-0">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {order.bagsDifferenceCount}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {order.bagCount > 0 && (
                  <span
                    className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full font-semibold shrink-0"
                    title={t("bag_count_title")}
                  >
                    <Package className="w-3.5 h-3.5" />
                    {t("bag_count_chip", { count: order.bagCount })}
                  </span>
                )}
                <OrderClientNote order={order} />
              </div>
              <LateBadge order={deliveryOrder} />
            </div>
          </TableCell>

          {/* Pickup:actualPickupTime → done; booked slot / estimatedPickupTime → pending */}
          <TableCell className="text-center">
            {order.actualPickupTime ? (
              <div className="flex flex-col items-center leading-tight gap-0.5">
                <span className="text-lg font-semibold text-emerald-700">{formatDate(order.actualPickupTime, locale)}</span>
                <span className="text-emerald-500 text-base font-medium">{formatTime(order.actualPickupTime, locale)}</span>
              </div>
            ) : order.pickup?.slotStart ? (
              <div className="flex flex-col items-center leading-tight gap-0.5">
                <span className="text-lg font-semibold text-gray-600">{formatDate(order.pickup.slotStart, locale)}</span>
                <span className="inline-flex items-center gap-1 text-[#0C6175] text-sm font-medium whitespace-nowrap" title={t("pickup_slot_booked")}>
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                  {formatRiyadhTimeRange(order.pickup.slotStart, order.pickup.slotEnd, locale) ??
                    formatTime(order.pickup.slotStart, locale)}
                </span>
                <span className="text-[11px] text-gray-400 whitespace-nowrap">
                  {tp(order.pickup.slotChosenBy === "admin" ? "chosen_by_admin" : "chosen_by_client")}
                </span>
                {PICKUP_PENDING.includes(order.status) && (
                  <TimeLeftBadge start={order.pickup.slotStart} kind="pickup" />
                )}
                <DriverVisibilityBadge
                  hiddenFromDriver={order.hiddenFromDriver}
                  slotStart={order.pickup.slotStart}
                  className="max-w-48"
                />
              </div>
            ) : order.estimatedPickupTime ? (
              <div className="flex flex-col items-center leading-tight gap-0.5">
                <span className="text-lg font-semibold text-gray-600">{formatDate(order.estimatedPickupTime, locale)}</span>
                <span className="text-gray-400 text-base font-medium">{formatTime(order.estimatedPickupTime, locale)}</span>
                {PICKUP_PENDING.includes(order.status) && (
                  <TimeLeftBadge start={order.estimatedPickupTime} kind="pickup" />
                )}
              </div>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-600 border border-amber-200 whitespace-nowrap">
                {t("no_pickup_date")}
              </span>
            )}
          </TableCell>

          {/* Delivery: the chosen slot, its live state and the admin's set/edit action */}
          <TableCell className="text-center">
            <div className="flex flex-col items-center gap-1.5">
              {order.chosenDeliverySlot ? (
                <DeliverySlotText slot={order.chosenDeliverySlot} />
              ) : order.deliveryState === "not_chosen" ? null : order.delivery?.scheduledDate ? (
                <div className="flex flex-col items-center leading-tight gap-0.5">
                  <span className="text-lg font-semibold text-gray-800">{formatDate(order.delivery.scheduledDate, locale)}</span>
                  <span className="text-gray-400 text-sm">{t("slot_not_set")}</span>
                </div>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-500 border border-slate-200 whitespace-nowrap">
                  {t("no_delivery_date")}
                </span>
              )}
              <DeliveryStateBadge order={deliveryOrder} />
              <SetDeliveryTimeButton order={deliveryOrder} />
            </div>
          </TableCell>

          <TableCell className="text-center text-sm">
            <div className="flex flex-col items-center gap-0.5">
              <span>
                {order.branchId?.nameAr || order.branchId?.name || (
                  <span className="text-gray-300">{t("no_value")}</span>
                )}
              </span>
              {order.pickupLocation ? (
                <OrderDistrict
                  location={order.pickupLocation}
                  written={order.pickup?.address?.area}
                  className="max-w-48"
                  primaryClassName="text-base"
                />
              ) : (
                <span
                  className="max-w-40 truncate text-xs text-gray-400"
                  title={writtenDistrict || undefined}
                >
                  {writtenDistrict || t("no_value")}
                </span>
              )}
            </div>
          </TableCell>

          <TableCell className="text-center font-medium">
            {order.driver?.name ?? t("no_driver")}
          </TableCell>

          <TableCell className="text-center">
            <OrderPriorityBadge priority={order.isExpressWash} />
          </TableCell>

          <TableCell className="text-center">
            <OrderStatusBadge status={order.status} />
          </TableCell>

          <TableCell className="text-center">
            <OrderStatusChanger
              orderId={order._id}
              currentStatus={order.status}
              orderType={order.orderType}
              isSorted={(order.sortedItems?.length ?? 0) > 0}
            />
          </TableCell>

          <TableCell className="text-center">
            <OrderSortAction
              orderId={order._id}
              isSorted={(order.sortedItems?.length ?? 0) > 0}
              status={order.status}
            />
          </TableCell>

          <TableCell className="text-center">
            <OrderActions order={order} />
          </TableCell>
        </OrderDeliveryRow>
        </Fragment>
        );
      })}
    </TableBody>
  );
}
