import { Order } from "./order";

/** One order on the schedule: only what its card shows. */
export type ScheduleOrder = Pick<Order, "_id" | "orderNumber" | "status" | "client" | "pickup" | "bagCount"> &
  Partial<
    Pick<
      Order,
      | "driver"
      | "branchId"
      | "delivery"
      | "pickupLocation"
      | "deliveryLocation"
      | "estimatedPickupTime"
      | "actualPickupTime"
      | "chosenDeliverySlot"
      | "deliveryState"
      | "isLate"
      | "lateSince"
      | "currentTaskType"
      | "specialInstructions"
      | "isExpressWash"
    >
  >;

/* ── GET /api/admin/orders/schedule?from&to&driverId&branchId ── */
export interface OrderScheduleResponse {
  success: boolean;
  data: {
    from: string;
    to: string;
    /** every order whose pickup or delivery time falls in [from, to) */
    orders: ScheduleOrder[];
    /** open pickups with no time yet (not limited by the range) */
    unscheduled: ScheduleOrder[];
  };
}
