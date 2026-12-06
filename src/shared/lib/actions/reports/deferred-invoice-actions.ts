"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";
import { getCustomers } from "@/shared/lib/services/customers/get-customers";
import { CreateDeferredInvoiceBody, Invoice } from "../../types/reports/invoice";

/**
 * Errors come back as 4xx with an Arabic `message` for the admin. It is returned,
 * not thrown: Next.js hides the message of an error thrown by a server action in production.
 */
export type DeferredResult =
  | { success: true; message?: string; data: Invoice }
  | { success: false; message: string };

async function post(path: string, body?: unknown): Promise<DeferredResult> {
  const session = await getServerSession(authOptions);
  const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/invoices${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.accessToken}`,
    },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      success: false,
      message: typeof json?.message === "string" && json.message ? json.message : `HTTP ${res.status}`,
    };
  }
  // the invoices list and the stats cards
  revalidateTag("invoices", {});
  revalidateTag("invoice-stats", {});
  revalidatePath("/[locale]/reports", "page");
  return { success: true, message: json?.message, data: json?.data };
}

/** Give a client a package now; they pay later through the returned payment link */
export async function createDeferredInvoice(body: CreateDeferredInvoiceBody) {
  return post("/deferred", body);
}

/** A new payment link; the old one stops working */
export async function renewPaymentLink(invoiceId: string) {
  return post(`/${encodeURIComponent(invoiceId)}/payment-link`);
}

/** The client paid outside the link (cash, transfer…) */
export async function markInvoicePaid(invoiceId: string, note?: string) {
  return post(`/${encodeURIComponent(invoiceId)}/mark-paid`, note?.trim() ? { note: note.trim() } : {});
}

/** Cancel a deferred invoice: its bags are taken back and it counts nowhere; the link stops working */
export async function cancelDeferredInvoice(invoiceId: string, reason?: string) {
  return post(`/${encodeURIComponent(invoiceId)}/cancel`, reason?.trim() ? { reason: reason.trim() } : {});
}

export interface CustomerOption {
  _id: string;
  name?: string;
  phone: string;
}

/** Clients by name or phone, for the deferred invoice dialog */
export async function searchCustomersAction(search: string): Promise<CustomerOption[]> {
  const term = search.trim();
  if (term.length < 2) return [];
  const { data } = await getCustomers({ search: term, limit: 8 });
  return (data ?? []).map((c) => ({ _id: c._id, name: c.name, phone: c.phone }));
}
