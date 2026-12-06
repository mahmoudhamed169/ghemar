export interface CreatePromoCodeBody {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  expiryDate: string;
  usageLimit: number;
  /** empty = every package */
  applicablePackages: string[];
  applicableCities: string[];
  /** uses per client, 0 = unlimited (server default 1) */
  maxUsagePerUser?: number;
}

export interface CreatePromoCodeResponse {
  success: boolean;
  message: string;
  data?: {
    _id: string;
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    expiryDate: string;
    isActive: boolean;
  };
}
