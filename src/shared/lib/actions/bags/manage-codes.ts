"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath } from "next/cache";
import { BatchCode, CodeKind, CodeSelection } from "../../types/bags/batch";

async function adminFetch(path: string, init: RequestInit = {}) {
  const session = await getServerSession(authOptions);
  return apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/bags${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.accessToken}`,
    },
    cache: "no-store",
  });
}

/** All codes of a saved batch, to print it again */
export async function getBatchCodesAction(
  batchId: string,
  type: CodeKind,
  onlyUnused = false,
): Promise<BatchCode[]> {
  const params = new URLSearchParams({ type, onlyUnused: String(onlyUnused) });
  const res = await adminFetch(`/batches/${encodeURIComponent(batchId)}/codes?${params}`);
  if (!res.ok) throw new Error(`Failed to fetch batch codes: ${res.status}`);
  const json = await res.json();
  return json.data ?? [];
}

/** Record that codes were printed (count + last print date) */
export async function markPrintedAction(selection: CodeSelection): Promise<void> {
  const res = await adminFetch(`/mark-printed`, {
    method: "POST",
    body: JSON.stringify(selection),
  });
  if (!res.ok) throw new Error(`Failed to record print: ${res.status}`);
  revalidatePath("/[locale]/bags", "page");
}

/** Delete codes that were never used. Used ones are kept and counted as skipped. */
export async function deleteUnusedAction(
  selection: CodeSelection,
): Promise<{ deleted: number; skipped: number }> {
  const res = await adminFetch(`/delete-unused`, {
    method: "POST",
    body: JSON.stringify(selection),
  });
  if (res.status === 403) throw new Error("forbidden");
  if (!res.ok) throw new Error(`Failed to delete codes: ${res.status}`);
  const json = await res.json();
  revalidatePath("/[locale]/bags", "page");
  return json.data ?? { deleted: 0, skipped: 0 };
}
