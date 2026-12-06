"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { deferredWhatsappText } from "./invoice-data";
import type { InvoiceData } from "./invoice-modal";
import PaymentLinkButtons from "../deferred/payment-link-buttons";
import DeferredStatusBadge from "../deferred/deferred-status-badge";

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="font-medium text-gray-800 text-left break-words">{value}</span>
    </div>
  );
}

// Deferred invoice: payment status, due date, note, how / when it was paid, and the link while unpaid
export default function InvoiceDeferredDetails({ invoice }: { invoice: InvoiceData }) {
  const t = useTranslations("Reports.deferred");
  const locale = useLocale();
  const d = invoice.deferred;
  if (!d) return null;

  const dateLocale = locale === "ar" ? "ar-SA" : "en-GB";
  const unpaid = d.status === "unpaid";
  const overdue = !!d.overdue;
  const cancelled = d.status === "cancelled";
  const cancelledAt = d.cancelledAt
    ? `${formatRiyadhDate(d.cancelledAt, dateLocale) ?? ""} ${formatRiyadhTime(d.cancelledAt, dateLocale) ?? ""}`.trim()
    : undefined;
  const paidAt = d.paidAt
    ? `${formatRiyadhDate(d.paidAt, dateLocale) ?? ""} ${formatRiyadhTime(d.paidAt, dateLocale) ?? ""}`.trim()
    : undefined;

  return (
    <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-3 flex flex-col gap-1">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-amber-800">{t("details.title")}</span>
        <DeferredStatusBadge status={d.status} paidVia={d.paidVia} />
      </div>
      <div className="divide-y divide-amber-100">
        <Row
          label={t("details.dueDate")}
          value={
            d.dueDate ? (
              <span className={overdue ? "text-red-600" : undefined}>
                {formatRiyadhDate(d.dueDate, dateLocale)}
                {overdue && ` · ${t("overdue")}`}
              </span>
            ) : undefined
          }
        />
        <Row label={t("details.note")} value={d.note} />
        {cancelled && (
          <>
            <Row label={t("details.cancelledAt")} value={cancelledAt} />
            <Row label={t("details.cancelReason")} value={d.cancelReason} />
            <Row
              label={t("details.bagsTakenBack")}
              value={d.bagsTakenBack !== undefined ? String(d.bagsTakenBack) : undefined}
            />
          </>
        )}
        {!unpaid && !cancelled && (
          <>
            <Row
              label={t("details.paidVia")}
              value={d.paidVia === "manual" ? t("manually") : d.paidVia === "link" ? t("viaLink") : undefined}
            />
            <Row label={t("details.paidAt")} value={paidAt} />
            <Row label={t("details.paidNote")} value={d.paidNote} />
          </>
        )}
      </div>

      {unpaid && d.paymentLink && (
        <div className="flex flex-col gap-2 pt-2">
          <span className="text-xs text-gray-500">{t("paymentLink")}</span>
          <code className="block rounded-lg bg-white border px-2 py-1.5 text-[11px] break-all" dir="ltr">
            {d.paymentLink}
          </code>
          <PaymentLinkButtons
            link={d.paymentLink}
            phone={d.clientPhone}
            whatsappText={deferredWhatsappText({
              name: invoice.clientName === "-" ? undefined : invoice.clientName,
              packageName: invoice.packageName ?? "",
              amount: invoice.total,
              link: d.paymentLink,
            })}
          />
        </div>
      )}
    </div>
  );
}
