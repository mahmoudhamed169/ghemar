"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  CreatePromoCodeBody,
  CreatePromoCodeResponse,
} from "../../types/promocode/create-promo-code";

export async function createPromoCodeAction(
  body: CreatePromoCodeBody,
): Promise<CreatePromoCodeResponse> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/promo-codes`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  // the server's Arabic message is returned, not thrown:
  // Next.js hides thrown messages of server actions in production
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return { success: false, message: typeof json?.message === "string" ? json.message : "" };
  }

  revalidateTag("promo-codes", {});
  revalidatePath("/[locale]/promo-codes", "page");

  return json;
}
