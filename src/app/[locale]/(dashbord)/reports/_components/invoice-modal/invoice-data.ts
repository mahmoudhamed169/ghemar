import { Invoice, isUnpaidDeferred } from "@/shared/lib/types/reports/invoice";
import type { InvoiceData } from "./invoice-modal";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";

export function formatInvoiceDate(date?: string, locale = "ar") {
  // invoices keep Latin digits in Arabic, as before
  return formatRiyadhDate(date, locale === "ar" ? "ar-u-nu-latn" : locale) ?? "-";
}

/** money values always show two decimals: 174.29999999999998 → "174.30" */
export function formatAmount(value?: number | null) {
  return (Number(value) || 0).toFixed(2);
}

/** rounds to two decimals but keeps a number (for Excel cells) */
export function roundAmount(value?: number | null) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function getInvoicePackageName(invoice: Invoice, locale = "ar") {
  // no package but tied to an order → the customer paid the urgent order fee
  if (!invoice.packageId && invoice.orderId) {
    return locale === "ar" ? "رسوم طلب مستعجل" : "Urgent order fee";
  }
  if (!invoice.packageId) return "-";
  return locale === "ar"
    ? invoice.packageId.nameAr || invoice.packageId.name || "-"
    : invoice.packageId.name || invoice.packageId.nameAr || "-";
}

/** one name, for prints and messages; undefined when there is none (or the account was deleted) */
export function getInvoiceClientName(invoice: Pick<Invoice, "user">) {
  const { user } = invoice;
  return user?.name || user?.nameAr || user?.nameEn || undefined;
}

/** orderId comes back either as a plain id or as a populated order object */
export function getInvoiceOrderNumber(invoice: Invoice) {
  const order = invoice.orderId;
  if (!order) return "";
  if (typeof order === "object") return String(order.orderNumber ?? order._id ?? "");
  return String(order);
}

/** an unpaid deferred invoice past its due date (checked when the page is rendered) */
export function isOverdueDeferred(invoice: Pick<Invoice, "deferred">, now = Date.now()) {
  const due = invoice.deferred?.dueDate;
  return isUnpaidDeferred(invoice) && !!due && new Date(due).getTime() < now;
}

/** How the invoice was paid, for screens and prints */
export function getPaymentMethodLabel(invoice: Invoice, locale = "ar") {
  if (invoice.method === "deferred") {
    const status = invoice.deferred?.status ?? "paid";
    const ar = { unpaid: "بالآجل - غير مدفوعة", paid: "بالآجل - مدفوعة", cancelled: "بالآجل - ملغاة" };
    const en = { unpaid: "Deferred - unpaid", paid: "Deferred - paid", cancelled: "Deferred - cancelled" };
    return (locale === "ar" ? ar : en)[status];
  }
  return invoice.gateway || invoice.method || "-";
}

/** wa.me wants digits only, with the country code: +966 5x → 9665x; a local 05x gets 966 */
export function whatsappUrl(phone: string | undefined, text: string) {
  let digits = (phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (/^5\d{8}$/.test(digits)) digits = `966${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function deferredWhatsappText(p: { name?: string; packageName: string; amount: number; link: string }) {
  const greeting = p.name?.trim() ? `مرحباً ${p.name.trim()}،` : "مرحباً،";
  return `${greeting} تم إضافة باقة ${p.packageName} لحسابك. يمكنك دفع مبلغ ${formatAmount(p.amount)} ر.س عبر الرابط: ${p.link}`;
}

export function mapInvoiceToInvoiceData(
  invoice: Invoice,
  locale = "ar",
): InvoiceData {
  return {
    invoiceId: invoice._id,
    clientName: getInvoiceClientName(invoice) ?? "-",
    clientPhone: invoice.user?.phone,
    orderNumber: getInvoiceOrderNumber(invoice) || invoice.packageId?._id || "-",
    driverName: getPaymentMethodLabel(invoice, locale),
    date: formatInvoiceDate(invoice.createdAt, locale),
    baseAmount: invoice.amount,
    discount: invoice.discountAmount || 0,
    vatPercent: 0,
    total: invoice.amount,
    status: invoice.status,
    currency: invoice.currency,
    packageName: getInvoicePackageName(invoice, locale),
    unpaid: isUnpaidDeferred(invoice),
    cancelled: invoice.status === "cancelled" || invoice.deferred?.status === "cancelled",
    deferred:
      invoice.method === "deferred" && invoice.deferred
        ? {
            status: invoice.deferred.status,
            dueDate: invoice.deferred.dueDate,
            overdue: isOverdueDeferred(invoice),
            note: invoice.deferred.note,
            paidAt: invoice.deferred.paidAt,
            paidVia: invoice.deferred.paidVia,
            paidNote: invoice.deferred.paidNote,
            paymentLink: invoice.paymentLink ?? null,
            clientPhone: invoice.user?.phone,
            cancelledAt: invoice.deferred.cancelledAt,
            cancelReason: invoice.deferred.cancelReason,
            bagsTakenBack: invoice.deferred.bagsTakenBack,
          }
        : undefined,
  };
}
