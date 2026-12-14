import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { getLocale, getTranslations } from "next-intl/server";

import { canCancelDeferred, Invoice, isUnpaidDeferred } from "@/shared/lib/types/reports/invoice";
import ClientName from "@/shared/components/client-name";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import DeferredStatusBadge from "./deferred/deferred-status-badge";
import DeferredRowActions from "./deferred/deferred-row-actions";
import OrderStatusBadge from "./order-status-badge";
import { InvoiceModalTrigger } from "./invoice-modal";
import {
  formatAmount,
  formatInvoiceDate,
  getInvoiceClientName,
  getInvoiceOrderNumber,
  getInvoicePackageName,
  isOverdueDeferred,
  mapInvoiceToInvoiceData,
} from "./invoice-modal/invoice-data";

interface ReportsTableBodyProps {
  invoices: Invoice[];
  page: number;
  limit: number;
}

export default async function ReportsTableBody({
  invoices,
  page,
  limit,
}: ReportsTableBodyProps) {
  const locale = await getLocale();
  const t = await getTranslations("Reports");
  const td = await getTranslations("Reports.deferred");

  if (!invoices.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={10} className="h-28 text-center text-gray-500">
            {t("table.empty")}
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }

  return (
    <TableBody>
      {invoices.map((invoice, index) => {
        const isDeferred = invoice.method === "deferred" && !!invoice.deferred;
        const unpaid = isUnpaidDeferred(invoice);
        const dueDate = invoice.deferred?.dueDate;
        const overdue = isOverdueDeferred(invoice);
        return (
        <TableRow
          key={invoice._id}
          className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
        >
          <TableCell className="text-center text-sm text-gray-500">
            {(page - 1) * limit + index + 1}
          </TableCell>
          <TableCell className="text-center font-medium whitespace-nowrap">
            {invoice._id}
          </TableCell>
          <TableCell className="text-center font-medium whitespace-nowrap">
            {getInvoiceOrderNumber(invoice) || "-"}
          </TableCell>
          <TableCell className="text-center font-medium whitespace-nowrap">
            <div className="flex flex-col items-center gap-0.5">
              <ClientName client={invoice.user} fallback="-" className="max-w-52" />
              {invoice.user?.phone && (
                <a
                  href={`tel:${invoice.user.phone}`}
                  dir="ltr"
                  className="text-xs font-normal text-gray-500 hover:text-[#0C6175] hover:underline"
                >
                  {invoice.user.phone}
                </a>
              )}
            </div>
          </TableCell>
          <TableCell className="text-center whitespace-nowrap">
            {getInvoicePackageName(invoice, locale)}
          </TableCell>
          <TableCell className="text-center text-gray-600 whitespace-nowrap">
            {formatInvoiceDate(invoice.createdAt, locale)}
          </TableCell>
          <TableCell className="text-center font-medium whitespace-nowrap">
            {formatAmount(invoice.amount)} {invoice.currency}
          </TableCell>
          <TableCell className="text-center text-gray-600 whitespace-nowrap">
            {formatAmount(invoice.discountAmount)} {invoice.currency}
          </TableCell>
          <TableCell className="text-center">
            {isDeferred ? (
              // a deferred invoice is "completed" (package given): its payment is deferred.status
              <div className="flex flex-col items-center gap-1">
                <span className="text-[11px] font-medium text-gray-500">{td("method")}</span>
                <DeferredStatusBadge status={invoice.deferred!.status} paidVia={invoice.deferred!.paidVia} />
                {invoice.deferred!.status === "cancelled" && invoice.deferred!.cancelReason && (
                  <span className="text-[11px] text-gray-400 max-w-40 truncate" title={invoice.deferred!.cancelReason}>
                    {invoice.deferred!.cancelReason}
                  </span>
                )}
                {dueDate && invoice.deferred!.status !== "cancelled" && (
                  <span className={`text-[11px] whitespace-nowrap ${overdue ? "text-red-600 font-medium" : "text-gray-400"}`}>
                    {td("due", { date: formatRiyadhDate(dueDate, locale === "ar" ? "ar-SA" : "en-GB") ?? "" })}
                    {overdue && ` · ${td("overdue")}`}
                  </span>
                )}
              </div>
            ) : (
              <OrderStatusBadge status={invoice.status} />
            )}
          </TableCell>
          <TableCell className="text-center">
            <div className="flex items-center justify-center gap-1">
              {isDeferred && (unpaid || canCancelDeferred(invoice)) && (
                <DeferredRowActions
                  invoiceId={invoice._id}
                  paymentLink={unpaid ? invoice.paymentLink : null}
                  canCancel={canCancelDeferred(invoice)}
                  clientName={getInvoiceClientName(invoice)}
                  clientPhone={invoice.user?.phone}
                  packageName={getInvoicePackageName(invoice, "ar")}
                  amount={invoice.amount}
                />
              )}
              <InvoiceModalTrigger
                invoiceId={invoice._id}
                invoice={mapInvoiceToInvoiceData(invoice, locale)}
              />
            </div>
          </TableCell>
        </TableRow>
        );
      })}
    </TableBody>
  );
}
