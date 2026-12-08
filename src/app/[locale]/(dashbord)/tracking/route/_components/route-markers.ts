import type { OrderStatus } from "@/shared/lib/types/orders/order";

/** the bags left the client: shown with their own marker */
const PICKUP_STATUSES: OrderStatus[] = ["picked_up_from_customer", "first_bag_collected"];
/** the bags reached the client */
const DELIVERY_STATUSES: OrderStatus[] = ["delivered_to_customer", "bags_delivered_and_linked"];

export type EventKind = "pickup" | "delivery" | "other";

export function eventKind(status: OrderStatus): EventKind {
  if (PICKUP_STATUSES.includes(status)) return "pickup";
  if (DELIVERY_STATUSES.includes(status)) return "delivery";
  return "other";
}

export const EVENT_COLORS: Record<EventKind, string> = {
  pickup: "#2563EB",
  delivery: "#16A34A",
  other: "#6B7280",
};

export const ROUTE_COLOR = "#0C6175";
export const STOP_COLOR = "#D97706";

/** a round badge with a letter / glyph, for start, end, stops and events */
export function badgeHtml(color: string, glyph: string, size = 26) {
  return `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;
    border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;
    font:700 ${Math.round(size * 0.45)}px/1 system-ui,sans-serif;box-sizing:border-box;">${glyph}</div>`;
}

/** the driver's position while scrubbing the timeline */
export function playheadHtml() {
  return `<div style="width:22px;height:22px;border-radius:9999px;background:#F5A623;border:3px solid #fff;
    box-shadow:0 0 0 4px rgba(245,166,35,.35),0 1px 4px rgba(0,0,0,.4);box-sizing:border-box;"></div>`;
}
