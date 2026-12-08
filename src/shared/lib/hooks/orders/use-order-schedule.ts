"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminGet, AdminApiError } from "@/shared/lib/utils/admin-api";
import { OrdersResponse } from "@/shared/lib/types/orders/order";
import { OrderScheduleResponse, ScheduleOrder } from "@/shared/lib/types/orders/schedule";
import { ORDER_STAGES } from "@/shared/lib/utils/order-stages";
import { pickupWindow, windowOf } from "@/shared/lib/utils/order-schedule";

export const ORDER_SCHEDULE_KEY = "order-schedule";

const OPEN_STATUSES = [...ORDER_STAGES.pickup, ...ORDER_STAGES.laundry, ...ORDER_STAGES.return];
const PICKUP_STAGE = new Set<string>(ORDER_STAGES.pickup);

export interface ScheduleData {
  orders: ScheduleOrder[];
  unscheduled: ScheduleOrder[];
  /** true when the server has no schedule endpoint yet: built from the open orders only */
  openOnly: boolean;
}

/**
 * Until the server has /orders/schedule: the open orders, kept when their pickup or delivery
 * falls in the range. Finished orders are left out (there are too many to page through).
 */
async function fromOpenOrders(params: { from: string; to: string; driverId?: string }): Promise<ScheduleData> {
  const res = await adminGet<OrdersResponse>("orders", {
    status: OPEN_STATUSES.join(","),
    limit: "500",
    ...(params.driverId && { driverId: params.driverId }),
  });
  const from = Date.parse(params.from);
  const to = Date.parse(params.to);
  const inRange = (o: ScheduleOrder) =>
    (["pickup", "delivery"] as const).some((kind) => {
      const w = windowOf(o, kind);
      const t = w ? Date.parse(w.start) : NaN;
      return t >= from && t < to;
    });
  return {
    orders: res.data.filter(inRange),
    unscheduled: res.data.filter((o) => PICKUP_STAGE.has(o.status) && !pickupWindow(o)),
    openOnly: true,
  };
}

export function useOrderSchedule(params: { from: string; to: string; driverId?: string }) {
  return useQuery({
    queryKey: [ORDER_SCHEDULE_KEY, params],
    queryFn: async (): Promise<ScheduleData> => {
      try {
        const res = await adminGet<OrderScheduleResponse>("orders/schedule", params);
        return { orders: res.data.orders ?? [], unscheduled: res.data.unscheduled ?? [], openOnly: false };
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 404) return fromOpenOrders(params);
        throw error;
      }
    },
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
    enabled: !!params.from && !!params.to,
  });
}
