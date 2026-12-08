"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { revalidatePath, revalidateTag } from "next/cache";

export interface UpdateCustomerInput {
  name?: string;
  /** "" clears it. Arabic letters only, else 400 NAME_LANGUAGE_MISMATCH */
  nameAr?: string;
  /** "" clears it. Latin letters only, else 400 NAME_LANGUAGE_MISMATCH */
  nameEn?: string;
  email?: string;
  purchasedBarcodesCount?: number;
  receivedBagsCount?: number;
  preferredLanguage?: "ar" | "en";
  cityId?: string;
  isActive?: boolean;
}

export interface UpdateCustomerResult {
  success: boolean;
  message?: string;
  errors?: { code?: string; field?: string };
}

export async function updateCustomerAction(
  customerId: string,
  input: UpdateCustomerInput,
): Promise<UpdateCustomerResult> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/users/${customerId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    },
  );

  if (!res.ok) {
    // a 400 says which field is wrong (e.g. errors.code = "NAME_LANGUAGE_MISMATCH", errors.field = "nameAr")
    const json = await res.json().catch(() => null);
    return {
      success: false,
      message: "فشل تحديث بيانات العميل",
      errors: res.status === 400 && json?.errors && typeof json.errors === "object" ? json.errors : undefined,
    };
  }

  revalidateTag("customers", {});
  revalidatePath("/[locale]/customers", "page");

  return { success: true };
}
