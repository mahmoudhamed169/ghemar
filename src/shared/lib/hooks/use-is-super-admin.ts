"use client";

import { useSession } from "next-auth/react";
import { checkIsSuperAdmin } from "@/shared/lib/utils/is-super-admin";

/** a branch admin only ever sees their own branch; the super admin may pick one */
export function useIsSuperAdmin() {
  const { data: session } = useSession();
  return checkIsSuperAdmin(session?.user?.role, session?.user?.isBranchAdmin);
}
