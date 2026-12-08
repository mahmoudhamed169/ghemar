"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminGet } from "@/shared/lib/utils/admin-api";
import {
  DriverLocationsResponse,
  DriverRouteResponse,
  LateCountResponse,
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
