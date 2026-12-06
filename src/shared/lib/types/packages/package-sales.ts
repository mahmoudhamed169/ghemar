/** Sales of one package (completed payments that bought it) */
export interface PackageSales {
  packageId: string;
  salesCount: number;
  revenue: number;
  /** distinct clients who bought it */
  subscribers: number;
  /** purchases not expired yet */
  activeSubscriptions: number;
  /** deferred: given now, paid later (missing on older servers) */
  byMethod: { gateway: number; supermarket: number; adminManual: number; deferred?: number };
  lastSaleAt: string | null;
}

export interface PackageSalesResponse {
  success: boolean;
  data: PackageSales[];
}

export type SubscriptionMethod = "gateway" | "supermarket" | "admin_manual" | "deferred";

/** One purchase of a package by a client */
export interface PackageSubscriber {
  _id: string;
  user: {
    _id: string;
    name?: string;
    phone?: string;
    clientCode?: string;
    availableBags?: number;
  } | null;
  method: SubscriptionMethod;
  gateway?: string | null;
  amount: number;
  discountAmount?: number;
  activationCode?: string;
  activatedBy?: { _id: string; name?: string } | null;
  activationReason?: string;
  purchasedAt: string;
  expiresAt: string;
  isActive: boolean;
  usedBags?: number;
}

export interface PackageSubscribersResponse {
  success: boolean;
  data: PackageSubscriber[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    package: { _id: string; name?: string; nameAr?: string; price: number; bagCount: number };
  };
}

export interface PackageSubscribersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "expired";
}
