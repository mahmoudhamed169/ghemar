"use client";

import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Order, OrderLocation, SortedItem } from "@/shared/lib/types/orders/order";
import {
  MapPin,
  Phone,
  User,
  Truck,
  Calendar,
  Clock,
  Package,
  Shirt,
  Printer,
  DoorOpen,
  Handshake,
  Check,
  CalendarClock,
  Route,
  ExternalLink,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useOrder } from "@/shared/lib/hooks/orders/use-order";
import { usePieceTypeLabel } from "@/shared/lib/hooks/orders/use-piece-type-label";
import { districtName, otherWrittenDistrict } from "@/shared/lib/utils/order-location";
import { formatRiyadhDate, formatRiyadhSlot, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { DeliveryStateBadge, SetDeliveryTimeButton } from "./order-delivery-state";
import OrderSortEdit from "./order-sort-edit";
import { SetPickupTimeButton } from "./set-pickup-time-dialog";
import DriverVisibilityBadge from "./driver-visibility-badge";
import ClientName from "@/shared/components/client-name";
import { formatClientName } from "@/shared/lib/utils/client-name";

interface OrderDetailsSheetProps {
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* ─── helpers ─── */

function buildAddress(address?: NonNullable<Order["pickup"]>["address"]) {
  if (!address) return null;
  const parts = [
    address.street,
    address.building && `مبنى ${address.building}`,
    address.floor && `دور ${address.floor}`,
    address.apartment && `شقة ${address.apartment}`,
    address.area,
    address.city,
  ];
  return parts.filter(Boolean).join("، ") || null;
}

function formatDate(dateStr?: string) {
  return formatRiyadhDate(dateStr, "ar-SA", { year: "numeric", month: "long", day: "numeric" });
}

function formatDateTime(dateStr?: string) {
  const date = formatRiyadhDate(dateStr, "ar-SA");
  const time = formatRiyadhTime(dateStr, "ar-SA");
  return date && time ? `${date} ${time}` : null;
}

/* ─── print ─── */

function buildReceiptHTML(
  order: Order,
  r: ReturnType<typeof useTranslations<"orders.receipt">>,
  statusLabel: string,
): string {
  const pickupAddress = buildAddress(order.pickup.address);
  const pickupSlot = formatRiyadhSlot(order.pickup.slotStart, order.pickup.slotEnd, "ar");
  const createdDate = formatDate(order.createdAt);
  const createdTime = formatRiyadhTime(order.createdAt, "ar-SA");
  const hr = `<hr/>`;

  function row(label: string, value?: string | number | null, ltr = false) {
    if (!value && value !== 0) return "";
    return `<div class="row"><span class="lbl">${label}</span><span class="val"${ltr ? ' dir="ltr"' : ""}>${value}</span></div>`;
  }

  const bagsSection =
    (order.bags?.length ?? 0) > 0
      ? `${hr}<div class="center bold" style="font-size:10px">${r("bag_barcodes")}</div>
       ${(order.bags ?? []).map((b) => `<div class="center" style="font-family:monospace;font-size:10px;letter-spacing:1px;margin:3px 0">${b.barcode}</div>`).join("")}`
      : "";

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8"/>
<title>فاتورة — ${order.orderNumber}</title>
<style>
  @page { size: 72mm auto; margin: 4mm 3mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.75; color: #000; background: #fff; width: 66mm; }
  .center { text-align: center; }
  .bold   { font-weight: 700; }
  .lg     { font-size: 14px; letter-spacing: 1px; }
  .sm     { font-size: 10px; color: #555; }
  .row    { display: flex; justify-content: space-between; gap: 6px; }
  .lbl    { color: #555; flex-shrink: 0; }
  .val    { text-align: left; }
  hr      { border: none; border-top: 1px dashed #999; margin: 5px 0; }
  .urgent { border: 2px solid #000; text-align: center; font-weight: 700; font-size: 12px; padding: 2px 0; margin: 5px 0; letter-spacing: 2px; }
</style>
</head>
<body>
  <div class="center bold lg">${r("company_name")}</div>
  <div class="center sm">${r("company_subtitle")}</div>
  ${hr}
  <div class="center sm">${r("order_number_label")}</div>
  <div class="center bold" style="font-size:12px">${order.orderNumber}</div>
  <div class="center sm">${createdDate} — ${createdTime}</div>
  ${order.isExpressWash ? `<div class="urgent">${r("urgent")}</div>` : ""}
  ${hr}
  ${row(r("client"), formatClientName(order.client) || order.client.name)}
  ${row(r("phone"), order.client.phone, true)}
  ${row(r("district"), districtName(order.pickupLocation, "ar") ?? order.pickup.address?.area)}
  ${row(r("city"), order.pickup.address?.city)}
  ${row(r("address"), pickupAddress ?? undefined)}
  ${row(r("notes"), order.pickup.address?.notes)}
  ${hr}
  ${pickupSlot ? row(r("pickup"), pickupSlot) : order.pickup.scheduledDate ? row(r("pickup"), `${formatDate(order.pickup.scheduledDate)} — ${order.pickup.scheduledTime ?? ""}`) : ""}
  ${order.delivery.scheduledDate ? row(r("delivery_label"), `${formatDate(order.delivery.scheduledDate)} — ${order.delivery.scheduledTime ?? ""}`) : ""}
  ${hr}
  ${row(r("order_type"), order.orderType === "laundry_pickup" ? r("order_type_laundry") : r("order_type_delivery"))}
  ${row(r("bag_count"), order.bagCount)}
  ${row(r("priority"), order.isExpressWash ? r("priority_express") : r("priority_normal"))}
  ${row(r("order_status"), statusLabel)}
  ${order.packageId ? row(r("package"), order.packageId.nameAr) : ""}
  ${order.driver ? `${hr}${row(r("driver"), order.driver.name)}${row(r("driver_phone"), order.driver.phone, true)}` : ""}
  ${order.specialInstructions ? `${hr}${row(r("instructions"), order.specialInstructions)}` : ""}
  ${bagsSection}
  ${hr}
  <div class="center sm">${r("thank_you")}</div>
  <div class="center sm">${r("footer")}</div>
  <script>
    window.onload = function () { window.print(); window.onafterprint = function () { window.close() } }
  <\/script>
</body>
</html>`;
}

/* ─── sub-components ─── */

function DetailCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 flex items-start gap-2.5">
      <div className="mt-0.5 text-[#0C6175]">
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-xs text-gray-400">{label}</span>
        <span className="text-sm font-medium text-[#000709] break-words">
          {value ?? "—"}
        </span>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-bold text-[#000709] pt-2">{children}</p>;
}

function MapEmbed({ lat, lng }: { lat: number; lng: number }) {
  return (
    <div className="w-full h-44 rounded-xl overflow-hidden border border-gray-100">
      <iframe
        className="w-full h-full"
        src={`https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`}
        loading="lazy"
        title="موقع الطلب"
      />
    </div>
  );
}

/** the district of a point, and a button that opens the point in Google Maps */
function LocationLine({ location }: { location: OrderLocation }) {
  const t = useTranslations("orderLocation");
  const locale = useLocale();
  const name = districtName(location, locale);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span
        className={`inline-flex min-w-0 items-center gap-1.5 text-lg font-bold ${location.area ? "text-[#000709]" : "text-amber-700"}`}
      >
        <MapPin className="w-5 h-5 shrink-0 text-[#0C6175]" />
        <span className="break-words">{name ?? t(location.area ? "unknownDistrict" : "outsideZones")}</span>
        {name && !location.area && <span className="text-xs font-medium">({t("outsideZones")})</span>}
      </span>
      <Button
        asChild
        variant="outline"
        size="sm"
        className="h-8 border-gray-200 hover:bg-gray-50 text-[#0C6175]"
      >
        <a href={location.mapUrl} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="w-4 h-4" />
          {t("openMap")}
        </a>
      </Button>
    </div>
  );
}

/* ─── activity timeline ─── */

const ACTOR_MODEL_AR: Record<string, string> = {
  System: "النظام",
  Driver: "السائق",
  Admin:  "المشرف",
  User:   "العميل",
};

function ActivityTimeline({ order, ts }: { order: Order; ts: (k: string) => string }) {
  const sorted = [...order.statusHistory].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  if (!sorted.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
        <Clock className="w-8 h-8 text-gray-200" />
        <p className="text-sm">لا يوجد نشاط بعد</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* vertical line */}
      <div className="absolute right-[21px] top-3 bottom-3 w-px bg-gray-100" />

      <div className="space-y-1">
        {sorted.map((entry, i) => {
          const dateStr = formatRiyadhDate(entry.timestamp, "ar-SA");
          const timeStr = formatRiyadhTime(entry.timestamp, "ar-SA");
          // a driver assigned by the system = automatic assignment, not an admin
          const isAutoAssigned =
            entry.status === "driver_assigned" && entry.actorModel === "System";
          const actorLabel = isAutoAssigned
            ? "تعيين تلقائي"
            : (ACTOR_MODEL_AR[entry.actorModel] ?? entry.actorModel);
          const statusLabel = ts(entry.status as Parameters<typeof ts>[0]);

          return (
            <div key={i} className="flex gap-4 items-start pr-1">
              {/* checkmark icon */}
              <div className="relative z-10 shrink-0 mt-0.5">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  i === 0
                    ? "bg-[#0C6175] shadow-sm shadow-[#0C6175]/30"
                    : "bg-emerald-50 border border-emerald-200"
                }`}>
                  <Check className={`w-3.5 h-3.5 stroke-[3] ${i === 0 ? "text-white" : "text-emerald-500"}`} />
                </div>
              </div>

              {/* content */}
              <div className={`flex-1 pb-5 ${i === sorted.length - 1 ? "pb-0" : ""}`}>
                <p className={`text-sm font-semibold ${i === 0 ? "text-[#0C6175]" : "text-[#000709]"}`}>
                  {statusLabel}
                </p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs text-gray-400">{dateStr}</span>
                  <span className="text-xs text-gray-300">·</span>
                  <span className="text-xs text-gray-400">{timeStr}</span>
                  <span className="text-xs text-gray-300">·</span>
                  <span className="text-xs text-gray-500 font-medium">
                    {actorLabel}
                    {entry.actor && entry.actor !== "system" && ` — ${entry.actor}`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── main ─── */

export default function OrderDetailsSheet({
  order,
  open,
  onOpenChange,
}: OrderDetailsSheetProps) {
  const t = useTranslations("orders.details");
  const r = useTranslations("orders.receipt");
  const ts = useTranslations("orders.status");
  const td = useTranslations("orders.delivery_time");
  const tp = useTranslations("orders.pickup_time");
  const pieceTypeLabel = usePieceTypeLabel();
  const locale = useLocale();

  const [activeTab, setActiveTab] = useState<"details" | "activity">("details");
  // pieces returned by an edit show right away; once the refreshed order
  // arrives (a new sortedItems array) the server's copy takes over again
  const [saved, setSaved] = useState<{ source: SortedItem[]; items: SortedItem[] } | null>(null);
  const sortedItems =
    saved && saved.source === order.sortedItems ? saved.items : (order.sortedItems ?? []);

  const statusLabel = ts(order.status as Parameters<typeof ts>[0]);
  // the point itself; pickupLocation is the same one, with its district
  const pickupPoint = order.pickupLocation ?? order.pickup.address?.coordinates;
  const writtenPickupDistrict = otherWrittenDistrict(order.pickup.address?.area, order.pickupLocation);
  // the list doesn't carry the delivery point, so it's fetched when the sheet opens
  const { data: details, isLoading: detailsLoading } = useOrder(order._id, { enabled: open });
  const deliveryLocation = details?.data?.order?.deliveryLocation;
  // held back until the point is known, so it doesn't show and then vanish
  const writtenDeliveryDistrict = detailsLoading
    ? null
    : otherWrittenDistrict(order.delivery.address?.area, deliveryLocation);
  const pickupAddress = buildAddress(order.pickup.address);
  const deliveryAddress = buildAddress(order.delivery.address);
  // a booked 2-hour pickup window replaces the plain date + time
  const pickupSlot = order.pickup.slotStart
    ? formatRiyadhSlot(order.pickup.slotStart, order.pickup.slotEnd, locale)
    : null;
  const hasBags = (order.bags?.length ?? 0) > 0;

  const handlePrint = () => {
    const win = window.open(
      "",
      "_blank",
      "width=420,height=700,toolbar=0,scrollbars=1",
    );
    if (!win) return;
    win.document.write(buildReceiptHTML(order, r, statusLabel));
    win.document.close();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        // the data-[side=left]:sm: prefix is needed to beat the sheet's own sm:max-w-sm cap
        className="w-full max-w-md data-[side=left]:sm:max-w-xl p-0 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-6 pb-4 border-b shrink-0">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-400">
              {t("order_number_label")}
            </span>
            <span className="text-base font-bold text-[#000709]">
              {order.orderNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-xs rounded-full px-3 py-1 border-[#0C6175] text-[#0C6175] bg-teal-50"
            >
              {statusLabel}
            </Badge>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-8 border-gray-200 hover:bg-gray-50 text-[#0C6175]"
            >
              <Link href={`/tracking/order/${encodeURIComponent(order._id)}`}>
                <Route className="w-4 h-4" />
                {t("track_order")}
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="h-8 w-8 p-0 border-gray-200 hover:bg-gray-50"
              title={t("print_tooltip")}
            >
              <Printer className="w-4 h-4 text-gray-500" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 py-2 border-b bg-gray-50/60 shrink-0">
          <button
            onClick={() => setActiveTab("details")}
            className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "details"
                ? "bg-white text-[#0C6175] shadow-sm"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            التفاصيل
          </button>
          <button
            onClick={() => setActiveTab("activity")}
            className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "activity"
                ? "bg-white text-[#0C6175] shadow-sm"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            النشاط
            {order.statusHistory.length > 0 && (
              <span className={`mr-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === "activity" ? "bg-[#0C6175]/10 text-[#0C6175]" : "bg-gray-200 text-gray-500"
              }`}>
                {order.statusHistory.length}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {activeTab === "activity" ? (
            <ActivityTimeline order={order} ts={ts} />
          ) : null}
          {activeTab === "details" && (<>
          {pickupPoint && (
            <>
              <SectionTitle>{t("pickup_location")}</SectionTitle>
              {order.pickupLocation && <LocationLine location={order.pickupLocation} />}
              <MapEmbed lat={pickupPoint.lat} lng={pickupPoint.lng} />
            </>
          )}

          <SectionTitle>{t("client_info")}</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <DetailCard
              icon={User}
              label={t("name")}
              value={<ClientName client={order.client} showMissing align="start" />}
            />
            <DetailCard
              icon={Phone}
              label={t("phone")}
              value={order.client.phone}
            />
          </div>

          <SectionTitle>{t("driver_info")}</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <DetailCard
              icon={Truck}
              label={t("name")}
              value={order.driver?.name}
            />
            <DetailCard
              icon={Phone}
              label={t("phone")}
              value={order.driver?.phone}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{t("pickup")}</SectionTitle>
            <SetPickupTimeButton order={order} className="pt-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {pickupSlot ? (
              <div className="col-span-2">
                <div className="rounded-xl border border-[#0C6175]/20 bg-teal-50/60 p-3 flex items-start gap-2.5">
                  <CalendarClock className="mt-0.5 w-4 h-4 shrink-0 text-[#0C6175]" />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs text-gray-500">
                      {t("pickup_slot")} ·{" "}
                      {tp(order.pickup.slotChosenBy === "admin" ? "chosen_by_admin" : "chosen_by_client")}
                    </span>
                    <span className="text-sm font-semibold text-[#000709] break-words">
                      {pickupSlot}
                    </span>
                    <DriverVisibilityBadge
                      hiddenFromDriver={order.hiddenFromDriver}
                      slotStart={order.pickup.slotStart}
                      className="self-start mt-1"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <DetailCard
                  icon={Calendar}
                  label={t("date")}
                  value={formatDate(order.pickup.scheduledDate) ?? undefined}
                />
                <DetailCard
                  icon={Clock}
                  label={t("time")}
                  value={order.pickup.scheduledTime ?? undefined}
                />
              </>
            )}
            {order.estimatedPickupTime && (
              <div className="col-span-2">
                <DetailCard
                  icon={Clock}
                  label={t("estimated_pickup_time")}
                  value={formatDateTime(order.estimatedPickupTime)}
                />
              </div>
            )}
            {order.actualPickupTime && (
              <div className="col-span-2">
                <DetailCard
                  icon={Check}
                  label={t("actual_pickup_time")}
                  value={formatDateTime(order.actualPickupTime)}
                />
              </div>
            )}
            {writtenPickupDistrict && (
              <DetailCard
                icon={MapPin}
                label={t("written_district")}
                value={writtenPickupDistrict}
              />
            )}
            <div className={writtenPickupDistrict ? "" : "col-span-2"}>
              <DetailCard
                icon={MapPin}
                label={t("address")}
                value={pickupAddress}
              />
            </div>
            {order.pickup.address?.notes && (
              <div className="col-span-2">
                <DetailCard
                  icon={MapPin}
                  label={t("notes")}
                  value={order.pickup.address.notes}
                />
              </div>
            )}
          </div>

          <SectionTitle>{t("delivery")}</SectionTitle>
          {deliveryLocation && <LocationLine location={deliveryLocation} />}
          <div className="grid grid-cols-2 gap-3">
            <DetailCard
              icon={Calendar}
              label={t("date")}
              value={formatDate(order.delivery.scheduledDate) ?? undefined}
            />
            <DetailCard
              icon={Clock}
              label={t("time")}
              value={order.delivery.scheduledTime ?? undefined}
            />
            <DetailCard
              icon={order.delivery.method === "leave_at_door" ? DoorOpen : Handshake}
              label={t("delivery_method")}
              value={order.delivery.method === "leave_at_door" ? t("method_leave_at_door") : t("method_hand_to_hand")}
            />

            {/* Delivery slot status */}
            <div className="col-span-2">
              <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm ${
                order.deliveryTimeChosen
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  order.deliveryTimeChosen ? "bg-emerald-500" : "bg-amber-400"
                }`} />
                {order.deliveryTimeChosen ? t("delivery_time_chosen") : t("delivery_time_not_chosen")}
                {typeof order.deliveryRemindersSent === "number" && order.deliveryRemindersSent > 0 && (
                  <span className="mr-auto text-xs opacity-70">
                    {order.deliveryRemindersSent} {t("delivery_reminders_sent")}
                  </span>
                )}
              </div>
            </div>

            {/* Chosen slot range */}
            {order.chosenDeliverySlot && (
              <div className="col-span-2">
                <div className="bg-gray-50 rounded-xl px-3 py-2.5 flex flex-col gap-1">
                  <span className="text-xs text-gray-400 font-medium">
                    {t("delivery_slot")} ·{" "}
                    {td(order.chosenDeliverySlot.chosenBy === "admin" ? "chosen_by_admin" : "chosen_by_client")}
                  </span>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#000709]" dir="ltr">
                    <span>{formatDateTime(order.chosenDeliverySlot.start)}</span>
                    <span className="text-gray-400 text-xs">{t("delivery_slot_to")}</span>
                    <span>{formatDateTime(order.chosenDeliverySlot.end)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Live delivery state + the admin's set/edit action */}
            {(order.deliveryState || order.canSetDeliveryTime) && (
              <div className="col-span-2 flex flex-wrap items-center gap-2">
                <DeliveryStateBadge order={order} />
                <SetDeliveryTimeButton order={order} className="ms-auto" />
              </div>
            )}

            {writtenDeliveryDistrict && (
              <DetailCard
                icon={MapPin}
                label={t("written_district")}
                value={writtenDeliveryDistrict}
              />
            )}
            <div className={writtenDeliveryDistrict ? "" : "col-span-2"}>
              <DetailCard
                icon={MapPin}
                label={t("address")}
                value={deliveryAddress}
              />
            </div>
          </div>

          {order.delivery.method === "leave_at_door" && order.delivery.proofImage && (
            <>
              <SectionTitle>{t("delivery_proof")}</SectionTitle>
              <div className="w-full rounded-xl overflow-hidden border border-gray-100">
                <img
                  src={order.delivery.proofImage}
                  alt={t("delivery_proof")}
                  className="w-full object-cover max-h-64"
                />
              </div>
            </>
          )}

          <SectionTitle>{t("order_details")}</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <DetailCard
              icon={Package}
              label={t("bag_count")}
              value={order.bagCount}
            />
            <DetailCard
              icon={Package}
              label={t("order_type")}
              value={
                order.orderType === "laundry_pickup"
                  ? t("order_type_laundry")
                  : t("order_type_delivery")
              }
            />
            {order.packageId && (
              <DetailCard
                icon={Package}
                label={t("package")}
                value={order.packageId.nameAr}
              />
            )}
            {order.needsBagsDelivery && (
              <div className="col-span-2">
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-orange-50 text-orange-700 text-sm">
                  <Package className="w-4 h-4 shrink-0" />
                  {t("needs_bags_delivery")}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{t("sorted_items")}</SectionTitle>
            <OrderSortEdit
              orderId={order._id}
              orderNumber={order.orderNumber}
              status={order.status}
              sortedItems={sortedItems}
              onSaved={(items) => setSaved({ source: order.sortedItems, items })}
            />
          </div>
          {sortedItems.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-2.5">
              <Shirt className="w-4 h-4 text-gray-300 shrink-0" />
              <span className="text-sm text-gray-400">{t("sorting_not_started")}</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {sortedItems.map((item) => (
                <div
                  key={item._id ?? item.itemType}
                  className="bg-gray-50 rounded-xl p-3 flex items-center gap-2.5"
                >
                  <Shirt className="w-4 h-4 text-[#0C6175] shrink-0" />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs text-gray-400 truncate">
                      {pieceTypeLabel(item.itemType)}
                    </span>
                    <span className="text-sm font-bold text-[#0C6175]">
                      × {item.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {hasBags && (
            <>
              <SectionTitle>{t("bag_barcodes")}</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                {(order.bags ?? []).map((bag) => (
                  <div
                    key={bag.bagId}
                    className="bg-gray-50 rounded-xl p-3 flex flex-col items-center gap-1"
                  >
                    <Package className="w-4 h-4 text-[#0C6175]" />
                    <span className="text-xs text-gray-400">{t("bag")}</span>
                    <span className="text-xs font-mono font-bold text-[#000709] break-all text-center">
                      {bag.barcode}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {order.specialInstructions && (
            <>
              <SectionTitle>{t("special_instructions")}</SectionTitle>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-sm text-gray-700">
                  {order.specialInstructions}
                </p>
              </div>
            </>
          )}
          </>)}
        </div>
      </SheetContent>
    </Sheet>
  );
}
