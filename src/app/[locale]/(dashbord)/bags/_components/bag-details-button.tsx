"use client";

import { useState } from "react";
import { History, Printer, ShoppingBag, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Bag, BagStatus } from "@/shared/lib/types/bags/bag";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import BagStatusBadge, { STATUS_CONFIG } from "./bag-status-badge";

function when(value?: string | null) {
  if (!value) return null;
  return `${formatRiyadhDate(value, "ar-SA") ?? ""} — ${formatRiyadhTime(value, "ar-SA") ?? ""}`;
}

const ACTOR_LABEL: Record<string, string> = {
  Admin: "الإدارة",
  Driver: "السائق",
  User: "العميل",
  System: "تحديث تلقائي مع الطلب",
};

// Bag history: every status it went through, when, and who/what caused it
export default function BagDetailsButton({ bag }: { bag: Bag }) {
  const [open, setOpen] = useState(false);
  const history = [...(bag.lifecycle ?? [])].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-1.5 text-sm border-gray-200 text-gray-700"
      >
        <History size={14} />
        السجل
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[520px] max-h-[88dvh] overflow-y-auto rounded-2xl p-6" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-lg font-bold text-[#000709]">
              <span className="font-mono tracking-wider" dir="ltr">{bag.barcode}</span>
              <BagStatusBadge status={bag.status} />
            </DialogTitle>
          </DialogHeader>

          {/* Summary */}
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Info label="تاريخ الإنشاء" value={when(bag.createdAt)} />
            <Info label="أول استخدام" value={when(bag.usedAt) ?? "لم يُستخدم بعد"} />
            <Info
              label="الطباعة"
              value={
                bag.printCount
                  ? `${bag.printCount} مرة — آخرها ${when(bag.lastPrintedAt) ?? ""}`
                  : "لم يُطبع من هنا بعد"
              }
              icon={<Printer className="w-3.5 h-3.5" />}
            />
            <Info label="الدفعة" value={bag.batchId} mono />
            {bag.assignedTo && (
              <Info
                label="العميل"
                value={`${bag.assignedTo.name ?? ""} ${bag.assignedTo.phone ?? ""}`}
                icon={<User className="w-3.5 h-3.5" />}
              />
            )}
            {bag.currentOrderId && (
              <Info
                label="الطلب"
                value={`#${bag.currentOrderId.orderNumber}${
                  bag.currentOrderId.driver?.name ? ` — ${bag.currentOrderId.driver.name}` : ""
                }`}
                icon={<ShoppingBag className="w-3.5 h-3.5" />}
              />
            )}
          </dl>

          {/* Timeline */}
          <div className="mt-2">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">سجل الحالات</h3>
            {history.length === 0 ? (
              <p className="text-sm text-gray-400">لا يوجد سجل</p>
            ) : (
              <ol className="relative border-r border-gray-200 pr-5 space-y-4">
                {history.map((entry, i) => {
                  const label =
                    STATUS_CONFIG[entry.status as BagStatus]?.label ?? entry.status;
                  return (
                    <li key={i} className="relative">
                      <span
                        className={`absolute -right-[26px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                          i === 0 ? "bg-[#0C6175]" : "bg-gray-300"
                        }`}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-[#000709]">{label}</span>
                        <span className="text-xs text-gray-400">
                          {ACTOR_LABEL[entry.actorModel] ?? entry.actorModel}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">{when(entry.timestamp)}</div>
                      {entry.notes && (
                        <div className="text-xs text-gray-400 mt-0.5" dir="auto">{entry.notes}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {bag.previousBarcodes?.length > 0 && (
            <div className="mt-2">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">باركودات سابقة</h3>
              <ul className="space-y-1 text-xs text-gray-500">
                {bag.previousBarcodes.map((p, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono" dir="ltr">{p.barcode}</span>
                    <span>{when(p.replacedAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Info({
  label,
  value,
  icon,
  mono,
}: {
  label: string;
  value?: string | null;
  icon?: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2">
      <dt className="flex items-center gap-1 text-xs text-gray-400">
        {icon}
        {label}
      </dt>
      <dd className={`text-sm text-gray-800 mt-0.5 break-all ${mono ? "font-mono" : ""}`}>
        {value || "—"}
      </dd>
    </div>
  );
}
