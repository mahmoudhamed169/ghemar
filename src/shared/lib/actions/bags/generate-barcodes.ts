"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";

// ─── Package (activation codes) ───────────────────────────────────────────────

export interface GeneratePackageBarcodesBody {
  count: number;
  /** at least one; with several, the client picks one when activating */
  packageIds: string[];
  /** total uses by all clients, 0 = unlimited (server default 1) */
  maxUses?: number;
  /** uses per client, 0 = unlimited (server default 1) */
  maxUsesPerUser?: number;
}

export interface GeneratedActivationCode {
  _id: string;
  code: string;
}

export interface GeneratePackageBarcodesResponse {
  success: boolean;
  message: string;
  data?: { batchId: string; count: number; codes: string[]; details?: GeneratedActivationCode[] };
}

export async function generatePackageBarcodesAction(
  body: GeneratePackageBarcodesBody,
): Promise<GeneratePackageBarcodesResponse> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/activation/generate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  // Errors come back as 400 with an Arabic `message` meant for the admin.
  // Returned (not thrown): Next.js hides thrown messages of server actions in production.
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      success: false,
      message: json?.message || `Failed to generate activation codes: ${res.status}`,
    };
  }

  revalidateTag("activation-codes", {});
  revalidatePath("/[locale]/bags", "page");
  return json;
}

// ─── Single bags ──────────────────────────────────────────────────────────────

export interface GenerateSingleBagsBody {
  count: number;
}

export interface GeneratedBag {
  _id: string;
  barcode: string;
  batchId: string;
}

export interface GenerateSingleBagsResponse {
  success: boolean;
  message: string;
  data: GeneratedBag[];
}

export async function generateSingleBagsAction(
  body: GenerateSingleBagsBody,
): Promise<GenerateSingleBagsResponse> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/bags/generate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok)
    throw new Error(`Failed to generate bags: ${res.status}`);

  revalidateTag("bags", {});
  revalidatePath("/[locale]/bags", "page");
  return res.json();
}
