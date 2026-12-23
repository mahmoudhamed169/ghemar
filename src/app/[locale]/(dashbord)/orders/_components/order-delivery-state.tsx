"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlarmClock, CalendarClock } from "lucide-react";
import { minutesSince } from "@/shared/lib/utils/tracking-math";
import DetailsRow from "@/shared/components/details-row";
import { cn } from "@/lib/utils";
import { Order } from "@/shared/lib/types/orders/order";
import { useDeliveryClock } from "@/shared/lib/hooks/orders/use-delivery-clock";
import {
  resolveDeliveryState,
  riyadhDayOffset,
  timeLeftParts,
} from "@/shared/lib/utils/delivery-state";
import { formatRiyadhDate, formatRiyadhTimeRange } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import SetDeliveryTimeDialog from "./set-delivery-time-dialog";

type DeliveryOrder = Pick<
  Order,
  "_id" | "deliveryState" | "chosenDeliverySlot" | "canSetDeliveryTime"
> &
  Partial<Pick<Order, "isLate" | "lateSince">>;

/** the API state, moved forward as the slot gets closer (shared 30s clock) */
function useLiveDeliveryState(order: DeliveryOrder) {
  const now = useDeliveryClock();
  const slotStart = order.chosenDeliverySlot?.start;
  const state =
    now === null
      ? (order.deliveryState ?? null)
      : resolveDeliveryState(order.deliveryState, slotStart, now);
  return { state, slotStart };
}

// a light tint plus a thin line on the leading edge; hover stays visible on top
const ROW_TINT: Record<string, string> = {
  due_soon: "bg-amber-400/10 hover:bg-amber-400/20 border-s-amber-400",
  due: "bg-emerald-500/10 hover:bg-emerald-500/20 border-s-emerald-500",
};

/**
 * An orders-table row: opens the order details when clicked, and is tinted
 * while its delivery slot is close or reached.
 */
export function OrderDeliveryRow({
  order,
  children,
}: {
  order: DeliveryOrder;
  children: React.ReactNode;
}) {
  const { state } = useLiveDeliveryState(order);

  return (
    <DetailsRow
      className={cn(
        "hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100",
        // "!" keeps the edge line on the last row, where the table drops row borders
        "border-s-[3px]! border-s-transparent transition-colors duration-300",
        // a late order is red whatever its delivery state
        order.isLate ? LATE_ROW_TINT : state && ROW_TINT[state],
      )}
    >
      {children}
    </DetailsRow>
  );
}

const LATE_ROW_TINT = "bg-red-50 hover:bg-red-100/70 border-s-red-500";

/** "late for 35 min", counted from lateSince on the shared 30 s clock */
export function LateBadge({ order }: { order: Pick<Order, "isLate" | "lateSince"> }) {
  const t = useTranslations("orders.late");
  const now = useDeliveryClock();
  if (!order.isLate) return null;

  const minutes = now === null ? null : minutesSince(order.lateSince, now);
  const text =
    minutes === null || minutes === 0
      ? t("justNow")
      : minutes < 60
        ? t("since", { minutes })
        : t("sinceHours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 });

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white whitespace-nowrap tabular-nums">
      <AlarmClock className="w-3.5 h-3.5 shrink-0" />
      {text}
    </span>
  );
}

/** text badge for the delivery state — the tint never carries the meaning alone */
export function DeliveryStateBadge({ order }: { order: DeliveryOrder }) {
  const t = useTranslations("orders.delivery_time");
  const { state, slotStart } = useLiveDeliveryState(order);

  // the time left, with "today" / "tomorrow", while the slot is still ahead
  if ((state === "scheduled" || state === "due_soon") && slotStart) {
    return <TimeLeftBadge start={slotStart} kind="delivery" />;
  }
  if (state === "due") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 whitespace-nowrap">
        {t("due")}
      </span>
    );
  }
  if (state === "not_chosen") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 whitespace-nowrap">
        {t("not_chosen")}
      </span>
    );
  }
  return null;
}

/** "Thursday 9 Oct" + "4:00 pm – 6:00 pm" + who chose it */
export function DeliverySlotText({
  slot,
  className,
}: {
  slot: NonNullable<Order["chosenDeliverySlot"]>;
  className?: string;
}) {
  const t = useTranslations("orders.delivery_time");
  const locale = useLocale();

  return (
    <div className={cn("flex flex-col items-center leading-tight gap-0.5", className)}>
      <span className="text-sm font-semibold text-gray-800 whitespace-nowrap">
        {formatRiyadhDate(slot.start, locale, {
          weekday: "long",
          day: "numeric",
          month: "short",
        })}
      </span>
      <span className="text-sm text-gray-500 font-medium whitespace-nowrap">
        {formatRiyadhTimeRange(slot.start, slot.end, locale)}
      </span>
      <span className="text-[11px] text-gray-400 whitespace-nowrap">
        {t(slot.chosenBy === "admin" ? "chosen_by_admin" : "chosen_by_client")}
      </span>
    </div>
  );
}

/** "set" / "edit" / "change delivery time" — renders nothing unless the admin is allowed to */
export function SetDeliveryTimeButton({
  order,
  className,
}: {
  order: DeliveryOrder;
  className?: string;
}) {
  const t = useTranslations("orders.delivery_time");
  const [open, setOpen] = useState(false);

  if (!order.canSetDeliveryTime) return null;

  // the admin may change any slot, including one the client chose
  const slot = order.chosenDeliverySlot;
  const label = !slot ? t("set") : slot.chosenBy === "admin" ? t("edit") : t("change");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-1 text-xs font-medium text-[#0C6175] hover:underline whitespace-nowrap",
          className,
        )}
      >
        <CalendarClock className="w-3.5 h-3.5" />
        {label}
      </button>
      <SetDeliveryTimeDialog
        orderId={order._id}
        currentSlot={slot}
        title={label}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

const TIME_LEFT_TONE = {
  today: "bg-emerald-100 text-emerald-800",
  soon: "bg-amber-100 text-amber-800",
  tomorrow: "bg-sky-100 text-sky-800",
  later: "bg-gray-100 text-gray-700",
};

/**
 * "today · 3 h 20 min left until delivery" (or pickup), on the shared 30 s clock.
 * Says the day in words, so the date can't be misread. Nothing before the clock
 * starts (server render) — and "pickup time reached" once a pickup's time has come.
 */
export function TimeLeftBadge({ start, kind }: { start: string; kind: "pickup" | "delivery" }) {
  const t = useTranslations("orders.time_left");
  const locale = useLocale();
  const now = useDeliveryClock();
  if (now === null) return null;

  const parts = timeLeftParts(start, now);
  if (!parts) {
    return kind === "pickup" ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 whitespace-nowrap">
        <AlarmClock className="w-3.5 h-3.5 shrink-0" />
        {t("pickup_due")}
      </span>
    ) : null;
  }

  const offset = riyadhDayOffset(start, now);
  const day = offset === 0 ? "today" : offset === 1 ? "tomorrow" : null;
  const units = [
    parts.days > 0 && t("days", { count: parts.days, number: formatNumber(parts.days, locale) }),
    parts.hours > 0 && t("hours", { count: parts.hours, number: formatNumber(parts.hours, locale) }),
    parts.minutes > 0 && t("minutes", { count: parts.minutes, number: formatNumber(parts.minutes, locale) }),
  ].filter((unit): unit is string => !!unit);
  const time = units.length === 2 ? t("and", { a: units[0], b: units[1] }) : units[0];
  const soon = parts.days === 0 && parts.hours === 0;
  const tone = soon ? "soon" : (day ?? "later");

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap tabular-nums ${TIME_LEFT_TONE[tone]}`}
    >
      <AlarmClock className="w-3.5 h-3.5 shrink-0" />
      {day && <span className="font-bold">{t(day)} ·</span>}
      {t(kind, { time })}
    </span>
  );
}
