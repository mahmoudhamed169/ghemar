import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { OrdersParams, OrdersResponse } from "../../types/orders/order";
import { RateLimitError } from "../../utils/rate-limit-error";

export const getOrders = cache(async function getOrders({
  page = 1,
  limit = 20,
  search = "",
  status,
  isExpressWash,
  dateFrom,
  dateTo,
  cityId,
  clientId,
  driverId,
  branchId,
  orderId,
  late,
  sort,
}: OrdersParams = {}): Promise<OrdersResponse> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    ...(search && { search }),
    ...(status && status.length > 0 && { status: Array.isArray(status) ? status.join(",") : status }),
    ...(isExpressWash !== undefined && {
      isExpressWash: String(isExpressWash),
    }),
    ...(dateFrom && { dateFrom }),
    ...(dateTo && { dateTo }),
    ...(cityId && { cityId }),
    ...(clientId && { clientId }),
    ...(driverId && { driverId }),
    ...(branchId && { branchId }),
    ...(orderId && { orderId }),
    ...(late && { late: "true" }),
    ...(sort && { sort }),
  });

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/orders?${params}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );

  if (res.status === 429) throw new RateLimitError("orders");
  if (!res.ok) throw new Error(`Failed to fetch orders: ${res.status}`);
  return res.json();
});
