import { OrderStatus } from "../orders/order";

/** a client is in exactly one of these; the counts add up to totalClients */
export const CLIENT_STATES = [
  "current",
  "gift_only",
  "finishing",
  "former",
  "gift_finished",
  "registered",
] as const;
export type ClientState = (typeof CLIENT_STATES)[number];

export function isClientState(value: unknown): value is ClientState {
  return CLIENT_STATES.includes(value as ClientState);
}

/** what the super admin may narrow the reports to */
export interface AnalyticsScope {
  branchId?: string;
  cityId?: string;
}

/** whole days in Riyadh, YYYY-MM-DD */
export interface DayRange {
  from: string;
  to: string;
}

interface Response<T> {
  success: boolean;
  data: T;
}

/* ── GET /api/admin/analytics/subscribers-summary ── */

export interface SubscribersSummary {
  asOf: string;
  totalClients: number;
  currentSubscribers: number;
  clientsWithBags: number;
  states: Record<ClientState, number>;
  bags: {
    unused: number;
    paid: number;
    gift: number;
    expiringSoon: number;
    expiringWithinDays: number;
    expiringClients: number;
  };
}
export type SubscribersSummaryResponse = Response<SubscribersSummary>;

/* ── GET /api/admin/analytics/clients and /new-clients ── */

export interface GrowthClient {
  clientId: string;
  name: string | null;
  nameAr: string | null;
  nameEn: string | null;
  phone: string;
  clientCode: string | null;
  district: string | null;
  state: ClientState;
  availableBags: number;
  paidBags: number;
  giftBags: number;
  expiringBags: number;
  nextExpiryAt: string | null;
  subscriptionsCount: number;
  ordersCount: number;
  revenue: number;
  registeredAt: string;
  firstUsedAt: string | null;
  lastOrder: { orderId: string; orderNumber: string; status: OrderStatus; createdAt: string } | null;
  lastDeliveredAt: string | null;
}

export interface GrowthClientsResponse extends Response<GrowthClient[]> {
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface NewClientsResponse extends GrowthClientsResponse {
  summary: {
    from: string;
    to: string;
    newClients: number;
    /** still subscribed today */
    stillSubscribed: number;
    /** made more than one order */
    cameBackForMore: number;
    previous: { from: string; to: string; newClients: number };
    changePercent: number | null;
  };
}

/* ── GET /api/admin/analytics/growth ── */

/** subscribersStart + newSubscribers + returned − stopped = subscribersEnd, always */
export interface GrowthFigures {
  from: string;
  to: string;
  subscribersStart: number;
  newSubscribers: number;
  returned: number;
  stopped: number;
  renewals: number;
  newClients: number;
  registrations: number;
  /** packages only; a deferred invoice counts once it is paid */
  revenue: number;
  net: number;
  subscribersEnd: number;
  growthPercent: number | null;
  churnPercent: number | null;
}

export interface MonthlyGrowth extends GrowthFigures {
  /** YYYY-MM */
  month: string;
}

export type GrowthResponse = Response<{
  asOf: string;
  period: GrowthFigures;
  previous: GrowthFigures;
  /** the oldest first */
  monthly: MonthlyGrowth[];
}>;

/* ── GET /api/admin/analytics/growth/daily ── */

export interface DailySnapshot {
  day: string;
  totalClients: number;
  states: Record<ClientState, number>;
  unusedBags: number;
  paidBags: number;
  giftBags: number;
}
export type DailySnapshotsResponse = Response<DailySnapshot[]>;

/* ── GET /api/admin/analytics/renewals ── */

export interface RenewalFigures {
  ended: number;
  renewed: number;
  /** ended less than renewalWindowDays ago: may still renew */
  pending: number;
  notRenewed: number;
  usedUp: number;
  expired: number;
  renewalPercent: number | null;
}

export interface PackageRenewals extends RenewalFigures {
  packageId: string;
  name: string;
  nameAr: string | null;
  bagCount: number;
}

export type RenewalsResponse = Response<{
  from: string;
  to: string;
  renewalWindowDays: number;
  total: RenewalFigures;
  packages: PackageRenewals[];
}>;

/* ── GET /api/admin/analytics/districts ── */

export interface DistrictOpportunity {
  key: string | null;
  /** null = the clients whose district is unknown */
  name: string | null;
  center: { lat: number; lng: number } | null;
  totalClients: number;
  currentSubscribers: number;
  formerSubscribers: number;
  neverSubscribed: number;
  subscriberPercent: number | null;
  revenue: number;
}

export type DistrictsResponse = Response<{ asOf: string; districts: DistrictOpportunity[] }>;
