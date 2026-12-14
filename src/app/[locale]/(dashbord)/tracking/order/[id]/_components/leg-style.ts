import type { OrderLegKey, OrderRouteLeg } from "@/shared/lib/types/tracking/tracking";
import { EVENT_COLORS } from "../../../route/_components/route-markers";

/** one colour for the pickup trips, one for the delivery trips — the same as their markers */
export const PHASE_COLORS: Record<OrderRouteLeg["phase"], string> = {
  pickup: EVENT_COLORS.pickup,
  delivery: EVENT_COLORS.delivery,
};

/** the driver is on his way without the bags: drawn dashed */
const DASHED: OrderLegKey[] = ["to_pickup", "to_laundry_pickup"];

export function isDashed(key: OrderLegKey) {
  return DASHED.includes(key);
}
