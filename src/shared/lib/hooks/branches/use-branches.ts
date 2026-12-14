"use client";

import { useQuery } from "@tanstack/react-query";
import { clientFetch } from "@/shared/lib/utils/client-fetch";
import { BranchesResponse } from "@/shared/lib/types/branches/branch";

export function useBranches(enabled = true) {
  return useQuery({
    queryKey: ["branches"],
    queryFn: async (): Promise<BranchesResponse> => {
      const res = await clientFetch("/api/branches");
      if (!res.ok) throw new Error("Failed to fetch branches");
      return res.json();
    },
    staleTime: 10 * 60_000,
    enabled,
  });
}
