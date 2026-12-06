export interface ActivationCodePackage {
  _id: string;
  name: string;
  nameAr?: string;
}

export interface ActivationCodeUser {
  _id: string;
  phone: string;
  name: string;
}

export interface ActivationCodeCreatedBy {
  _id: string;
  name: string;
}

/** One use of a code: who used it, on which package, when */
export interface ActivationCodeUsage {
  _id?: string;
  userId: ActivationCodeUser | null;
  packageId: ActivationCodePackage | null;
  usedAt: string;
}

/** The rules an admin sets on activation codes. 0 = unlimited. */
export interface ActivationCodeRules {
  packageIds: string[];
  maxUses: number;
  maxUsesPerUser: number;
}

export interface ActivationCode {
  _id: string;
  code: string;
  /** first allowed package (older codes have only this) */
  packageId: ActivationCodePackage | null;
  /** every package the code can be used on; empty on older codes */
  packageIds?: ActivationCodePackage[];
  /** total uses by all clients, 0 = unlimited (missing on older codes = 1) */
  maxUses?: number;
  /** uses per client, 0 = unlimited (missing on older codes = 1) */
  maxUsesPerUser?: number;
  /** missing on older codes: isUsed ? 1 : 0 */
  useCount?: number;
  usages?: ActivationCodeUsage[];
  /** no uses left (fully used) */
  isUsed: boolean;
  createdBy: ActivationCodeCreatedBy | null;
  createdAt: string;
  updatedAt: string;
  /** first use */
  usedAt?: string;
  /** first client */
  usedBy?: ActivationCodeUser | null;
  batchId?: string;
  printCount?: number;
  lastPrintedAt?: string;
  __v: number;
}

export interface ActivationCodesPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ActivationCodesResponse {
  success: boolean;
  message: string;
  data: ActivationCode[];
  pagination: ActivationCodesPagination;
}

export interface ActivationCodesParams {
  page?: number;
  limit?: number;
  packageId?: string;
  isUsed?: boolean;
}

/** Packages of a code, with the fallback for older codes */
export function codePackages(code: Pick<ActivationCode, "packageId" | "packageIds">): ActivationCodePackage[] {
  if (code.packageIds?.length) return code.packageIds;
  return code.packageId ? [code.packageId] : [];
}

/** Current rules of a code, with the defaults for older codes */
export function codeRules(code: Pick<ActivationCode, "packageId" | "packageIds" | "maxUses" | "maxUsesPerUser">): ActivationCodeRules {
  return {
    packageIds: codePackages(code).map((p) => p._id),
    maxUses: code.maxUses ?? 1,
    maxUsesPerUser: code.maxUsesPerUser ?? 1,
  };
}

export function codeUseCount(code: Pick<ActivationCode, "useCount" | "isUsed">): number {
  return code.useCount ?? (code.isUsed ? 1 : 0);
}
