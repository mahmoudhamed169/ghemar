export type InvoiceStatus = "pending" | "completed" | "failed" | "cancelled" | string;

export interface InvoiceUser {
  _id: string;
  phone?: string;
  email?: string;
  name?: string | null;
  nameAr?: string | null;
  nameEn?: string | null;
  clientCode?: string | null;
}

export interface InvoicePackage {
  _id: string;
  name?: string;
  nameAr?: string;
  bagCount?: number;
  price?: number;
}

export interface InvoiceOrder {
  _id: string;
  orderNumber?: string | number;
  status?: string;
}

export type InvoiceMethod = "gateway" | "supermarket" | "admin_manual" | "deferred";

/** A package given now and paid later through a payment link (or marked paid by hand) */
export type DeferredStatus = "unpaid" | "paid" | "cancelled";

export interface DeferredInfo {
  status: DeferredStatus;
  dueDate?: string;
  note?: string;
  linkCreatedAt?: string;
  paidAt?: string;
  paidVia?: "link" | "manual";
  /** admin id when marked paid by hand */
  paidBy?: string;
  paidNote?: string;
  gatewayTransactionId?: string;
  /** cancelled: the package's bags were taken back, the invoice counts nowhere */
  cancelledAt?: string;
  /** admin id */
  cancelledBy?: string;
  cancelReason?: string;
  /** bags removed from the client's balance */
  bagsTakenBack?: number;
}

export interface Invoice {
  _id: string;
  /** null when the client's account was deleted */
  user?: InvoiceUser | null;
  packageId?: InvoicePackage;
  /** the API returns either the raw id or the populated order */
  orderId?: string | InvoiceOrder | null;
  method?: InvoiceMethod | string;
  gateway?: string;
  /** only on unpaid deferred invoices; works until paid or replaced */
  paymentLink?: string | null;
  /** deferred invoices only. Their own `status` is completed (the package was given):
   *  whether the money came in is `deferred.status` */
  deferred?: DeferredInfo;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  promoCodeUsed?: string | null;
  discountAmount?: number;
  activationCode?: string;
  gatewayTransactionId?: string;
  paymentUrl?: string;
  completedAt?: string;
  /** bags of the package the client already used */
  usedBags?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface InvoicesPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface InvoicesParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  invoiceId?: string;
  clientId?: string;
  /** unpaid = deferred invoices not paid yet, cancelled = cancelled deferred invoices */
  paymentStatus?: PaymentStatusFilter;
}

export interface InvoicesResponse {
  success: boolean;
  data: Invoice[];
  pagination: InvoicesPagination;
}

export interface InvoiceResponse {
  success: boolean;
  data: Invoice;
}

export interface InvoiceStats {
  totalRevenue: number;
  invoicesThisMonth: number;
  paidInvoices: number;
  unpaidInvoices: number;
  /** deferred invoices still waiting for their money */
  deferredUnpaid?: { count: number; amount: number };
  /** only when a date range was sent */
  period?: InvoicePeriodStats;
}

export interface InvoicePeriodStats {
  fromDate: string | null;
  toDate: string | null;
  /** revenue of the paid invoices in the period */
  revenue: number;
  paidInvoices: number;
  /** all invoices in the period, paid or not */
  invoices: number;
}

export interface InvoiceStatsResponse {
  success: boolean;
  data: InvoiceStats;
}

export type PaymentStatusFilter = "paid" | "unpaid" | "cancelled";

export function isPaymentStatusFilter(value: unknown): value is PaymentStatusFilter {
  return value === "paid" || value === "unpaid" || value === "cancelled";
}

/**
 * The server cancels a deferred invoice unless it is already cancelled, was paid through the
 * link (refund it from the gateway first) or the client already used some of its bags.
 */
export function canCancelDeferred(invoice: Pick<Invoice, "method" | "deferred" | "usedBags">) {
  const d = invoice.deferred;
  if (invoice.method !== "deferred" || !d || d.status === "cancelled") return false;
  if (d.status === "paid" && d.paidVia === "link") return false;
  return !(invoice.usedBags && invoice.usedBags > 0);
}

/** Body of POST /api/admin/invoices/deferred */
export interface CreateDeferredInvoiceBody {
  userId: string;
  packageId: string;
  /** default: the package price */
  amount?: number;
  /** YYYY-MM-DD */
  dueDate?: string;
  note?: string;
}

export function isUnpaidDeferred(invoice: Pick<Invoice, "deferred">) {
  return invoice.deferred?.status === "unpaid";
}
