import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import { RateLimitError } from "../../utils/rate-limit-error";
import { CodeBatch, CodeKind } from "../../types/bags/batch";

export async function getBatches(type?: CodeKind): Promise<CodeBatch[]> {
  const session = await getServerSession(authOptions);
  const token = session?.accessToken;

  const params = new URLSearchParams(type ? { type } : {});

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/bags/batches?${params}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );

  if (res.status === 429) throw new RateLimitError("batches");
  if (!res.ok) throw new Error(`Failed to fetch batches: ${res.status}`);

  const json = await res.json();
  return json.data ?? [];
}
