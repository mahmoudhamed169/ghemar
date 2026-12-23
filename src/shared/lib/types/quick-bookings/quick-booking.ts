// Requests from the quick-booking page (ghemar.orlicode.com): a name and a phone
// that the team follows up by hand. They are not clients and not orders.

export const QUICK_BOOKING_STATUSES = ["new", "contacted", "booked", "paid", "cancelled"] as const;
export type QuickBookingStatus = (typeof QUICK_BOOKING_STATUSES)[number];

export const QUICK_BOOKING_FILTERS = ["all", ...QUICK_BOOKING_STATUSES] as const;
export type QuickBookingFilter = (typeof QUICK_BOOKING_FILTERS)[number];

/** the sources that have a name; any other value is shown as it came */
export const QUICK_BOOKING_SOURCES = ["tiktok", "meta", "snapchat", "google", "direct"] as const;

export const QUICK_BOOKING_NOTE_MAX = 500;

/** the server allows up to 100 */
export const QUICK_BOOKINGS_PAGE_SIZE = 20;

export const QUICK_BOOKING_PAGE_URL = "https://ghemar.orlicode.com";

export interface QuickBooking {
  _id: string;
  /** GH-XXXXXXXXXXXX */
  reference: string;
  name: string;
  phone: string;
  /** digits only, ready for wa.me */
  whatsappPhone: string;
  source: string;
  campaign?: string | null;
  createdAt: string;
  whatsappOpenedAt?: string | null;
  status: QuickBookingStatus;
  statusAt?: string | null;
  note?: string | null;
  handledBy?: { _id: string; name: string } | null;
}

export interface QuickBookingsResponse {
  success: true;
  data: QuickBooking[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

/** cumulative: contacted counts the booked and the paid too, booked counts the paid */
export interface QuickBookingFigures {
  visits: number;
  leads: number;
  whatsappOpened: number;
  contacted: number;
  booked: number;
  paid: number;
  cancelled: number;
}

export interface QuickBookingReport {
  from: string;
  to: string;
  /** conversionRate = leads ÷ visits, in %; null without visits */
  totals: QuickBookingFigures & { conversionRate: number | null };
  sources: (QuickBookingFigures & { source: string })[];
  /** only the days that had activity */
  daily: { day: string; visits: number; leads: number }[];
}

export interface QuickBookingReportResponse {
  success: true;
  data: QuickBookingReport;
}

export interface QuickBookingSettings {
  enabled: boolean;
  whatsappNumber: string;
  tiktokPixelId: string;
  tiktokEnabled: boolean;
}

export interface QuickBookingSettingsResponse {
  success: true;
  data: QuickBookingSettings;
}
