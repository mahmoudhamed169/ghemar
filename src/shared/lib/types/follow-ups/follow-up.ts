import { ClientNameFields } from "@/shared/lib/utils/client-name";

/** why to contact the client, in the order of the tabs */
export const FOLLOW_UP_REASONS = ["finished", "expired", "expiring_soon", "last_bag", "idle"] as const;
export type FollowUpReason = (typeof FOLLOW_UP_REASONS)[number];

/** what an admin may set */
export type FollowUpStatus = "open" | "contacted" | "not_interested";

/** all = every running one; closed = ended by itself */
export const FOLLOW_UP_FILTERS = ["open", "contacted", "not_interested", "closed", "all"] as const;
export type FollowUpFilter = (typeof FOLLOW_UP_FILTERS)[number];

export type FollowUpOutcome = "subscribed" | "ordered" | "superseded" | "cleared";

export const FOLLOW_UP_NOTE_MAX = 500;

export interface FollowUpClient extends ClientNameFields {
  _id: string;
  phone: string;
  clientCode?: string | null;
  availableBags: number;
  /** digits only, ready for wa.me; null when the number is not a usable one */
  whatsappPhone: string | null;
}

export interface FollowUp {
  _id: string;
  reason: FollowUpReason;
  status: FollowUpStatus;
  active: boolean;
  /** null when the client's account was deleted */
  client: FollowUpClient | null;
  /** what started it: last delivery, expiry date or last activity, by reason */
  referenceAt: string;
  dueAt: string;
  availableBags: number;
  expiringBags: number;
  lastOrderId?: string | null;
  lastOrderNumber?: string | null;
  lastOrderAt?: string | null;
  note?: string | null;
  contactedAt?: string | null;
  handledBy?: { _id: string; name: string } | null;
  handledAt?: string | null;
  closedAt?: string | null;
  outcome?: FollowUpOutcome | null;
}

export interface FollowUpsResponse {
  success: boolean;
  data: FollowUp[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface FollowUpsCountResponse {
  success: boolean;
  data: { open: number; byReason: Record<FollowUpReason, number> };
}

export interface FollowUpStatsResponse {
  success: boolean;
  data: {
    from: string;
    to: string;
    /** includes the clients who turned out not interested */
    contacted: number;
    subscribed: number;
    ordered: number;
    notInterested: number;
    subscribedPercent: number | null;
  };
}
