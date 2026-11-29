"use client";

import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, ArrowLeft, ArrowRight, BellOff, Loader2, PackageX, Undo2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { OrderStatus } from "@/shared/lib/types/orders/order";
import OrderStatusBadge from "./order-status-badge";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fromStatus: OrderStatus;
  toStatus: OrderStatus | null;
  /** reopening a cancelled / problem_reported order rather than moving back */
  isReopen: boolean;
  /** the target is before the pickup step and the order has linked bags */
  releasesBags: boolean;
  /** reopening a cancelled order takes back the refunded bags */
  retakesBags: boolean;
  isPending: boolean;
  onConfirm: () => void;
}

// moving an order back (or reopening it) always asks first: it can unlink the
// bags or take them back from the client's balance, and it sends no notification
export default function StatusBackConfirmDialog({
  open,
  onOpenChange,
  fromStatus,
  toStatus,
  isReopen,
  releasesBags,
  retakesBags,
  isPending,
  onConfirm,
}: Props) {
  const t = useTranslations("orders.status_changer");
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-[440px] rounded-2xl p-7" dir={dir}>
        <DialogHeader className="mb-1">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center">
              <Undo2 className="w-6 h-6 text-amber-600" />
            </div>
            <DialogTitle className="text-lg font-bold text-[#000709]">
              {t(isReopen ? "confirm_reopen_title" : "confirm_back_title")}
            </DialogTitle>
          </div>
        </DialogHeader>

        {toStatus && (
          <div className="flex flex-wrap items-center justify-center gap-2 py-2">
            <OrderStatusBadge status={fromStatus} />
            <Arrow className="w-4 h-4 text-gray-400 shrink-0" />
            <OrderStatusBadge status={toStatus} />
          </div>
        )}

        <ul className="space-y-2 text-sm">
          {releasesBags && (
            <li className="flex items-start gap-2 rounded-xl bg-amber-50 text-amber-800 px-3 py-2.5">
              <PackageX className="w-4 h-4 mt-0.5 shrink-0" />
              {t("warning_release_bags")}
            </li>
          )}
          {retakesBags && (
            <li className="flex items-start gap-2 rounded-xl bg-amber-50 text-amber-800 px-3 py-2.5">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              {t("warning_retake_bags")}
            </li>
          )}
          <li className="flex items-start gap-2 rounded-xl bg-gray-50 text-gray-600 px-3 py-2.5">
            <BellOff className="w-4 h-4 mt-0.5 shrink-0" />
            {t("warning_no_notification")}
          </li>
        </ul>

        <div className="flex gap-3 mt-3">
          <Button
            onClick={onConfirm}
            disabled={isPending || !toStatus}
            className="flex-1 h-11 bg-[#0C6175] hover:bg-[#0a5363] text-white rounded-xl"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : t("confirm")}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl"
          >
            {t("cancel")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
