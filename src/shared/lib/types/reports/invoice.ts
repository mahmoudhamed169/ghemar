export type InvoiceStatus = "pending" | "completed" | "failed" | "cancelled" | string;

export interface InvoiceUser {
  _id: string;
  phone?: string;
  email?: string;
  name?: string;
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
export interface DeferredInfo {
  status: "unpaid" | "paid";
  dueDate?: string;
  note?: string;
  linkCreatedAt?: string;
  paidAt?: string;
  paidVia?: "link" | "manual";
  /** admin id when marked paid by hand */
  paidBy?: string;
  paidNote?: string;
  gatewayTransactionId?: string;
}

export interface Invoice {
  _id: string;
  user?: InvoiceUser;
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
  /** unpaid = deferred invoices not paid yet */
  paymentStatus?: "paid" | "unpaid";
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
