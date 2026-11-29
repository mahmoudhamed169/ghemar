"use client";

import { useQuery } from "@tanstack/react-query";
import { clientFetch } from "@/shared/lib/utils/client-fetch";
import { OrderDetailResponse } from "@/shared/lib/types/orders/order";

export const orderQueryKey = (id: string) => ["order", id] as const;

async function fetchOrder(id: string): Promise<OrderDetailResponse> {
  const res = await clientFetch(`/api/orders/${id}`);
  if (!res.ok) throw new Error("Failed to fetch order");
  return res.json();
}

/** the order details (with statusFlow), only fetched while `enabled` */
export function useOrder(id: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<OrderDetailResponse>({
    queryKey: orderQueryKey(id),
    queryFn: () => fetchOrder(id),
    enabled: enabled && !!id,
    staleTime: 0,
  });
}
