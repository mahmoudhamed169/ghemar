"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminGet } from "@/shared/lib/utils/admin-api";
import {
  ClientLocationsResponse,
  DriverPunctualityResponse,
  SubscriptionsByAreaResponse,
  SubscriptionsGroupBy,
} from "@/shared/lib/types/analytics/analytics";

export function useClientLocations(params: {
  cityId?: string;
  areaCode?: string;
  subscribedOnly?: boolean;
}) {
  return useQuery({
    queryKey: ["client-locations", params],
    queryFn: () =>
      adminGet<ClientLocationsResponse>("analytics/client-locations", {
        cityId: params.cityId,
        areaCode: params.areaCode,
        ...(params.subscribedOnly && { subscribedOnly: true }),
      }),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useSubscriptionsByArea(params: {
  from: string;
  to: string;
  cityId?: string;
  groupBy?: SubscriptionsGroupBy;
}) {
  return useQuery({
    queryKey: ["subscriptions-by-area", params],
    queryFn: () => adminGet<SubscriptionsByAreaResponse>("analytics/subscriptions-by-area", params),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useDriverPunctuality(
  params: { from: string; to: string; driverId?: string },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["driver-punctuality", params],
    queryFn: () => adminGet<DriverPunctualityResponse>("analytics/driver-punctuality", params),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });
}
