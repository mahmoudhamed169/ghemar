import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";
import {
  PackageSalesResponse,
  PackageSubscribersParams,
  PackageSubscribersResponse,
} from "../../types/packages/package-sales";

async function authHeaders() {
  const session = await getServerSession(authOptions);
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session?.accessToken}`,
  };
}

/** Sales of every package that sold at least once */
export async function getPackageSales(): Promise<PackageSalesResponse> {
  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/packages/sales`,
    { method: "GET", headers: await authHeaders(), cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Failed to fetch package sales: ${res.status}`);
  return res.json();
}

/** Clients who bought one package (one row per purchase) */
export async function getPackageSubscribers(
  packageId: string,
  { page = 1, limit = 10, search, status }: PackageSubscribersParams = {},
): Promise<PackageSubscribersResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    ...(search && { search }),
    ...(status && { status }),
  });

  const res = await apiFetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/packages/${encodeURIComponent(packageId)}/subscribers?${params}`,
    { method: "GET", headers: await authHeaders(), cache: "no-store" },
  );
  if (res.status === 404) throw new Error("not-found");
  if (!res.ok) throw new Error(`Failed to fetch package subscribers: ${res.status}`);
  return res.json();
}
