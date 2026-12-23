"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminGet, adminPut, AdminApiError } from "@/shared/lib/utils/admin-api";
import {
  QuickBooking,
  QuickBookingFilter,
  QuickBookingReportResponse,
  QuickBookingSettings,
  QuickBookingSettingsResponse,
  QuickBookingsResponse,
  QuickBookingStatus,
} from "@/shared/lib/types/quick-bookings/quick-booking";

/** the list and the report start with this, so a change refreshes both */
const QUICK_BOOKINGS_KEY = "quick-bookings";
const SETTINGS_KEY = ["settings", "quick-booking"];

/** Riyadh days, YYYY-MM-DD; the server takes each as a whole day */
interface Range {
  from: string;
  to: string;
}

export function useQuickBookingReport(range: Range) {
  return useQuery({
    queryKey: [QUICK_BOOKINGS_KEY, "report", range],
    queryFn: () => adminGet<QuickBookingReportResponse>("quick-bookings/report", { ...range }),
    select: (res) => res.data,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useQuickBookings(
  params: Range & {
    status: QuickBookingFilter;
    source?: string;
    search?: string;
    page: number;
    limit: number;
  },
) {
  return useQuery({
    queryKey: [QUICK_BOOKINGS_KEY, "list", params],
    queryFn: () => adminGet<QuickBookingsResponse>("quick-bookings", { ...params }),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateQuickBooking(successMessage: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [QUICK_BOOKINGS_KEY] });

  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: QuickBookingStatus; note?: string }) =>
      adminPut<{ success: true; data: QuickBooking }>(`quick-bookings/${id}`, body),
    onSuccess: () => {
      toast.success(successMessage);
      return refresh();
    },
    onError: (error) => {
      toast.error(error.message);
      if (error instanceof AdminApiError && error.status === 404) return refresh();
    },
  });
}

export function useQuickBookingSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => adminGet<QuickBookingSettingsResponse>("settings/quick-booking"),
    select: (res) => res.data,
  });
}

/** send only the fields that changed, so another admin's change to the rest survives */
export function useUpdateQuickBookingSettings(successMessage: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (changes: Partial<QuickBookingSettings>) =>
      adminPut<QuickBookingSettingsResponse>("settings/quick-booking", changes),
    onSuccess: (res) => {
      toast.success(successMessage);
      if (res?.data) queryClient.setQueryData(SETTINGS_KEY, res);
      else return queryClient.invalidateQueries({ queryKey: SETTINGS_KEY });
    },
    // a wrong number comes back as a 400 with its reason
    onError: (error) => toast.error(error.message),
  });
}
