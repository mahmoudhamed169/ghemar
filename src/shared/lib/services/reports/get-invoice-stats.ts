import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { InvoiceStatsResponse } from "@/shared/lib/types/reports/invoice";

/** with fromDate / toDate (YYYY-MM-DD) the response also has that period's totals */
export async function getInvoiceStats({
  fromDate,
  toDate,
}: { fromDate?: string; toDate?: string } = {}): Promise<InvoiceStatsResponse> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const params = new URLSearchParams({
    ...(fromDate && { fromDate }),
    ...(toDate && { toDate }),
  });

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/invoices/stats?${params}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      cache: "no-store",
    },
  );

  if (!res.ok) throw new Error(`Failed to fetch invoice stats: ${res.status}`);
  return res.json();
}
