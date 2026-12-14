"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminGet, AdminApiError } from "@/shared/lib/utils/admin-api";
import {
  DriverLocationsResponse,
  DriverRouteResponse,
  LateCountResponse,
  OrderRouteResponse,
} from "@/shared/lib/types/tracking/tracking";

export const LATE_COUNT_KEY = ["late-orders-count"] as const;
export const DRIVER_LOCATIONS_KEY = ["driver-locations"] as const;

/** every driver's last position — every 20 s while the tab is visible (the server caches 10 s) */
export function useDriverLocations() {
  return useQuery({
    queryKey: DRIVER_LOCATIONS_KEY,
    queryFn: () => adminGet<DriverLocationsResponse>("drivers/locations"),
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
    staleTime: 10_000,
  });
}

/** one driver's path between two instants (at most 24 h) */
export function useDriverRoute(params: {
  driverId: string | null;
  from: string | null;
  to: string | null;
  raw?: boolean;
}) {
  const { driverId, from, to, raw } = params;
  return useQuery({
    queryKey: ["driver-route", driverId, from, to, !!raw],
    queryFn: () =>
      adminGet<DriverRouteResponse>(`drivers/${driverId}/route`, {
        from,
        to,
        ...(raw && { simplify: false }),
      }),
    enabled: !!driverId && !!from && !!to,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

/** one order's trips — every 20 s while one of them is still going on */
export function useOrderRoute(orderId: string) {
  return useQuery({
    queryKey: ["order-route", orderId],
    queryFn: () => adminGet<OrderRouteResponse>(`orders/${orderId}/route`),
    select: (res) => res.data,
    refetchInterval: (query) =>
      query.state.data?.data.legs.some((leg) => leg.inProgress) ? 20_000 : false,
    refetchIntervalInBackground: false,
    staleTime: 10_000,
    // a wrong or forbidden order stays that way
    retry: (count, error) => !(error instanceof AdminApiError && error.status < 500) && count < 2,
  });
}

/** the late orders badge in the sidebar — every 60 s */
export function useLateOrdersCount(enabled = true) {
  return useQuery({
    queryKey: LATE_COUNT_KEY,
    queryFn: () => adminGet<LateCountResponse>("orders/late-count"),
    select: (res) => res.data.count,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 30_000,
    enabled,
  });
}
