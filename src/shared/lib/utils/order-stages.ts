import { OrderStatus } from "@/shared/lib/types/orders/order";
import type { ScheduleKind } from "./order-schedule";

/**
 * Stages of the orders page: every status belongs to exactly one.
 *  - pickup:  not picked up yet (new, waiting for a driver, driver on the way, bags with the client)
 *  - laundry: picked up: with the driver, waiting for sorting, or being washed
 *  - return:  done and waiting to go back to the client (sorted by delivery time)
 *  - done:    delivered, cancelled or with a reported problem
 */
export const ORDER_STAGES = {
  pickup: [
    "awaiting_payment",
    "pending",
    "confirmed",
    "driver_assigned",
    "driver_on_way_to_pickup",
    "driver_arrived_at_pickup",
    "driver_preparing_bags",
    "driver_on_way_to_customer",
    "bags_delivered_and_linked",
  ],
  laundry: [
    "picked_up_from_customer",
    "first_bag_collected",
    "on_way_to_laundry",
    "delivered_to_laundry",
    "at_laundry",
  ],
  return: [
    "ready_for_return",
    "driver_on_way_to_laundry_pickup",
    "driver_arrived_at_laundry_pickup",
    "picked_from_laundry",
    "on_way_to_customer",
    "driver_arrived_at_customer",
  ],
  done: ["delivered_to_customer", "completed", "cancelled", "problem_reported"],
} as const satisfies Record<string, readonly OrderStatus[]>;

export type OrderStage = keyof typeof ORDER_STAGES;

export const ORDER_STAGE_KEYS = Object.keys(ORDER_STAGES) as OrderStage[];

export function isOrderStage(value: unknown): value is OrderStage {
  return typeof value === "string" && value in ORDER_STAGES;
}

export function stageOfStatus(status: string | null | undefined): OrderStage | undefined {
  if (!status) return undefined;
  return ORDER_STAGE_KEYS.find((k) => (ORDER_STAGES[k] as readonly string[]).includes(status));
}

/**
 * How a stage's rows are split into days, and sorted: waiting-for-pickup orders by their pickup
 * time, ready-to-return orders by their delivery time. Other stages keep the server's order.
 */
export function scheduleKindOfStage(
  stage: OrderStage | undefined,
  status: OrderStatus | OrderStatus[] | undefined,
): ScheduleKind | undefined {
  const s = stage ?? stageOfStatus(typeof status === "string" ? status : undefined);
  return s === "pickup" ? "pickup" : s === "return" ? "delivery" : undefined;
}
