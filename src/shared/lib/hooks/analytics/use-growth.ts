"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminGet } from "@/shared/lib/utils/admin-api";
import {
  AnalyticsScope,
  ClientState,
  DailySnapshotsResponse,
  DayRange,
  DistrictsResponse,
  GrowthClientsResponse,
  GrowthResponse,
  NewClientsResponse,
  RenewalsResponse,
  SubscribersSummaryResponse,
} from "@/shared/lib/types/analytics/growth";

interface ListParams {
  search?: string;
  page: number;
  limit: number;
}

/** every report below: the server keeps its numbers for 3 minutes, so asking sooner is useless */
function useReport<T>(
  path: string,
  params: Record<string, string | number | undefined>,
  enabled = true,
) {
  return useQuery({
    queryKey: ["analytics", path, params],
    queryFn: () => adminGet<T>(`analytics/${path}`, params),
    staleTime: 3 * 60_000,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useSubscribersSummary(scope: AnalyticsScope = {}) {
  return useReport<SubscribersSummaryResponse>("subscribers-summary", { ...scope });
}

/** the clients in one state; every client without a state */
export function useClientsByState(
  params: AnalyticsScope & ListParams & { state?: ClientState },
  enabled = true,
) {
  return useReport<GrowthClientsResponse>("clients", { ...params }, enabled);
}

/** clients whose first order was really picked up in the period */
export function useNewClients(params: AnalyticsScope & DayRange & ListParams) {
  return useReport<NewClientsResponse>("new-clients", { ...params });
}

export function useGrowth(params: AnalyticsScope & DayRange & { months?: number }) {
  return useReport<GrowthResponse>("growth", { ...params });
}

/** recorded per branch only: there is no figure per city */
export function useDailySnapshots(params: Pick<AnalyticsScope, "branchId"> & DayRange) {
  return useReport<DailySnapshotsResponse>("growth/daily", { ...params });
}

export function useRenewals(params: AnalyticsScope & DayRange) {
  return useReport<RenewalsResponse>("renewals", { ...params });
}

export function useDistricts(scope: AnalyticsScope) {
  return useReport<DistrictsResponse>("districts", { ...scope });
}
