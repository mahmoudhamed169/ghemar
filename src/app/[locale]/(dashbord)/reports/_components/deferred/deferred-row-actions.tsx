"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ban, CheckCircle2, Loader2, MoreVertical, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import {
  cancelDeferredInvoice,
  markInvoicePaid,
  renewPaymentLink,
} from "@/shared/lib/actions/reports/deferred-invoice-actions";
import { deferredWhatsappText } from "../invoice-modal/invoice-data";
import PaymentLinkButtons from "./payment-link-buttons";

interface DeferredRowActionsProps {
  invoiceId: string;
  /** unpaid invoices only: copy / WhatsApp / new link / mark paid */
  paymentLink?: string | null;
  /** not paid through the link and no bag used yet */
  canCancel: boolean;
  clientName?: string;
  clientPhone?: string;
  packageName: string;
  amount: number;
}

// Deferred invoice: copy / WhatsApp the link, make a new one, mark it paid, or cancel it
export default function DeferredRowActions({
  invoiceId,
  paymentLink,
  canCancel,
  clientName,
  clientPhone,
  packageName,
  amount,
}: DeferredRowActionsProps) {
  const t = useTranslations("Reports.deferred");
  const router = useRouter();
  const [dialog, setDialog] = useState<"renew" | "paid" | "cancel" | null>(null);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const run = (
    action: () => ReturnType<typeof renewPaymentLink>,
    done: string | ((res: Awaited<ReturnType<typeof renewPaymentLink>>) => string),
  ) =>
    startTransition(async () => {
      try {
        const res = await action();
        if (!res.success) {
          toast.error(res.message); // the server's Arabic message, as it is
          return;
        }
        toast.success(typeof done === "string" ? done : done(res));
        setDialog(null);
        setNote("");
        router.refresh();
      } catch {
        toast.error(t("error"));
      }
    });

  if (!paymentLink && !canCancel) return null;

  return (
    <>
      {paymentLink && (
        <PaymentLinkButtons
          compact
          link={paymentLink}
          phone={clientPhone}
          whatsappText={deferredWhatsappText({ name: clientName, packageName, amount, link: paymentLink })}
        />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" title={t("more")} aria-label={t("more")}>
            <MoreVertical size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {paymentLink && (
            <>
              <DropdownMenuItem onSelect={() => { setNote(""); setDialog("renew"); }} className="gap-2">
                <RefreshCw size={14} />
                {t("newLink")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { setNote(""); setDialog("paid"); }} className="gap-2">
                <CheckCircle2 size={14} />
                {t("markPaid")}
              </DropdownMenuItem>
            </>
          )}
          {canCancel && (
            <DropdownMenuItem
              onSelect={() => { setNote(""); setDialog("cancel"); }}
              className="gap-2 text-red-600 focus:text-red-700 focus:bg-red-50"
            >
              <Ban size={14} />
              {t("cancelInvoice")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog !== null} onOpenChange={(v) => !isPending && !v && setDialog(null)}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl p-6" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-right mt-2">
              {dialog === "renew" ? t("newLink") : dialog === "cancel" ? t("cancelTitle") : t("markPaidTitle")}
            </DialogTitle>
          </DialogHeader>

          {dialog === "renew" ? (
            <p className="text-sm text-gray-600 leading-relaxed">{t("newLinkConfirm")}</p>
          ) : dialog === "cancel" ? (
            <div className="flex flex-col gap-2">
              <ul className="list-disc ps-5 text-sm text-gray-600 leading-relaxed space-y-1">
                <li>{t("cancelBags", { packageName })}</li>
                <li>{t("cancelCounts")}</li>
                {paymentLink && <li>{t("cancelLink")}</li>}
              </ul>
              <label className="text-xs text-gray-500 mt-1">
                {t("cancelReason")} {t("optional")}
              </label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("cancelReasonPlaceholder")}
                className="min-h-16"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-gray-600 leading-relaxed">{t("markPaidHint")}</p>
              <label className="text-xs text-gray-500">
                {t("markPaidNote")} {t("optional")}
              </label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("markPaidNotePlaceholder")}
                className="min-h-16"
              />
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <Button
              disabled={isPending}
              onClick={() =>
                dialog === "renew"
                  ? run(() => renewPaymentLink(invoiceId), t("newLinkDone"))
                  : dialog === "cancel"
                    ? run(
                        () => cancelDeferredInvoice(invoiceId, note),
                        (res) => t("cancelDone", { count: res.success ? (res.data.deferred?.bagsTakenBack ?? 0) : 0 }),
                      )
                    : run(() => markInvoicePaid(invoiceId, note), t("markPaidDone"))
              }
              className={`flex-1 h-11 text-white rounded-xl ${
                dialog === "cancel" ? "bg-red-600 hover:bg-red-700" : "bg-[#0C6175] hover:bg-[#097188]"
              }`}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : dialog === "renew" ? (
                t("continue")
              ) : dialog === "cancel" ? (
                t("cancelConfirm")
              ) : (
                t("markPaidConfirm")
              )}
            </Button>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => setDialog(null)}
              className="flex-1 h-11 rounded-xl"
            >
              {t("cancel")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
