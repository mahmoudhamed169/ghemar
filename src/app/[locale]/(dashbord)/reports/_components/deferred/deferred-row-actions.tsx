"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, MoreVertical, RefreshCw } from "lucide-react";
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
  markInvoicePaid,
  renewPaymentLink,
} from "@/shared/lib/actions/reports/deferred-invoice-actions";
import { deferredWhatsappText } from "../invoice-modal/invoice-data";
import PaymentLinkButtons from "./payment-link-buttons";

interface DeferredRowActionsProps {
  invoiceId: string;
  paymentLink: string;
  clientName?: string;
  clientPhone?: string;
  packageName: string;
  amount: number;
}

// Unpaid deferred invoice: copy / WhatsApp the link, make a new one, or mark it paid
export default function DeferredRowActions({
  invoiceId,
  paymentLink,
  clientName,
  clientPhone,
  packageName,
  amount,
}: DeferredRowActionsProps) {
  const t = useTranslations("Reports.deferred");
  const router = useRouter();
  const [dialog, setDialog] = useState<"renew" | "paid" | null>(null);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const run = (action: () => ReturnType<typeof renewPaymentLink>, done: string) =>
    startTransition(async () => {
      try {
        const res = await action();
        if (!res.success) {
          toast.error(res.message); // the server's Arabic message, as it is
          return;
        }
        toast.success(done);
        setDialog(null);
        setNote("");
        router.refresh();
      } catch {
        toast.error(t("error"));
      }
    });

  return (
    <>
      <PaymentLinkButtons
        compact
        link={paymentLink}
        phone={clientPhone}
        whatsappText={deferredWhatsappText({ name: clientName, packageName, amount, link: paymentLink })}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" title={t("more")} aria-label={t("more")}>
            <MoreVertical size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setDialog("renew")} className="gap-2">
            <RefreshCw size={14} />
            {t("newLink")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("paid")} className="gap-2">
            <CheckCircle2 size={14} />
            {t("markPaid")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog !== null} onOpenChange={(v) => !isPending && !v && setDialog(null)}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl p-6" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-right mt-2">
              {dialog === "renew" ? t("newLink") : t("markPaidTitle")}
            </DialogTitle>
          </DialogHeader>

          {dialog === "renew" ? (
            <p className="text-sm text-gray-600 leading-relaxed">{t("newLinkConfirm")}</p>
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
                  : run(() => markInvoicePaid(invoiceId, note), t("markPaidDone"))
              }
              className="flex-1 h-11 bg-[#0C6175] hover:bg-[#097188] text-white rounded-xl"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : dialog === "renew" ? (
                t("continue")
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
