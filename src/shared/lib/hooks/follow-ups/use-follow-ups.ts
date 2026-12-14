"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminGet, adminPut, AdminApiError } from "@/shared/lib/utils/admin-api";
import {
  FollowUpFilter,
  FollowUpReason,
  FollowUpsCountResponse,
  FollowUpsResponse,
  FollowUpStatsResponse,
  FollowUpStatus,
} from "@/shared/lib/types/follow-ups/follow-up";

/** every follow-ups query starts with this: the list, the badge and the results refresh together */
const FOLLOW_UPS_KEY = "follow-ups";

interface Scope {
  branchId?: string;
}

/** the sidebar badge and the tabs' numbers — every 60 s while the tab is visible */
export function useFollowUpsCount(scope: Scope = {}, enabled = true) {
  return useQuery({
    queryKey: [FOLLOW_UPS_KEY, "count", scope],
    queryFn: () => adminGet<FollowUpsCountResponse>("follow-ups/count", { ...scope }),
    select: (res) => res.data,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 30_000,
    enabled,
  });
}

export function useFollowUps(
  params: Scope & {
    status: FollowUpFilter;
    reason?: FollowUpReason;
    search?: string;
    page: number;
    limit: number;
  },
) {
  return useQuery({
    queryKey: [FOLLOW_UPS_KEY, "list", params],
    queryFn: () => adminGet<FollowUpsResponse>("follow-ups", { ...params }),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

/** how many of the contacted clients subscribed, over the last 30 days (the server's default) */
export function useFollowUpStats(scope: Scope = {}) {
  return useQuery({
    queryKey: [FOLLOW_UPS_KEY, "stats", scope],
    queryFn: () => adminGet<FollowUpStatsResponse>("follow-ups/stats", { ...scope }),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}

/** the toasts live here, not in the row: the row is usually gone once the list refreshes */
export function useUpdateFollowUp(successMessage: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [FOLLOW_UPS_KEY] });

  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: FollowUpStatus; note?: string }) =>
      adminPut(`follow-ups/${id}`, body),
    onSuccess: () => {
      toast.success(successMessage);
      return refresh();
    },
    onError: (error) => {
      toast.error(error.message);
      // the client subscribed or changed meanwhile, or the follow-up is gone
      if (error instanceof AdminApiError && [404, 409].includes(error.status)) return refresh();
    },
  });
}
