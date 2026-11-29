"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";
import { OrderStatus, UpdateOrderStatusResult } from "../../types/orders/order";

// the admin may set any status of the order's flow, forward or back, plus
// cancelled / problem_reported. The backend releases, refunds or takes back
// bags on its own and reports the counts
export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
  deliveredBagsCount?: number,
): Promise<UpdateOrderStatusResult> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const body: Record<string, unknown> = { status };
  if (status === "delivered_to_customer" && deliveredBagsCount !== undefined) {
    body.deliveredBagsCount = deliveredBagsCount;
  }

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/orders/${orderId}/status`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    // e.g. 400 "not in this order's flow" or "the client already used the bags":
    // the server's Arabic message is shown as it is
    return { success: false, message: json?.message };
  }

  revalidateTag("orders", {});
  revalidatePath("/[locale]/orders", "page");

  // the fields may sit under data or at the top level
  const data = json?.data ?? json ?? {};
  return {
    success: true,
    message: json?.message ?? data.message,
    status: data.status,
    fromStatus: data.fromStatus,
    direction: data.direction,
    refundedBags: data.refundedBags ?? 0,
    releasedBags: data.releasedBags ?? 0,
    retakenBags: data.retakenBags ?? 0,
  };
}
