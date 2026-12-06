"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";
import { BatchCode, CodeKind, CodeSelection } from "../../types/bags/batch";
import { ActivationCodeRules } from "../../types/bags/activation-code";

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

// ─── Activation code rules (packages + number of uses) ──────────────────────

/** Only the fields that changed. 0 = unlimited. */
export type ActivationRulesPatch = Partial<ActivationCodeRules>;

export type EditRulesResult =
  | { success: true; message?: string }
  | { success: false; message: string };

async function putRules(path: string, patch: ActivationRulesPatch): Promise<EditRulesResult> {
  const session = await getServerSession(authOptions);
  const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/activation${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.accessToken}`,
    },
    body: JSON.stringify(patch),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  // errors are 400 with an Arabic message for the admin; returned, not thrown,
  // because Next.js hides thrown messages of server actions in production
  if (!res.ok) {
    return { success: false, message: json?.message || `Failed to update activation codes: ${res.status}` };
  }
  revalidateTag("activation-codes", {});
  revalidatePath("/[locale]/bags", "page");
  return { success: true, message: json?.message };
}

/** Edit the rules of one activation code */
export async function updateActivationCodeAction(id: string, patch: ActivationRulesPatch) {
  return putRules(`/codes/${encodeURIComponent(id)}`, patch);
}

/** Edit the rules of every code of a batch */
export async function updateActivationBatchAction(batchId: string, patch: ActivationRulesPatch) {
  return putRules(`/batches/${encodeURIComponent(batchId)}`, patch);
}
