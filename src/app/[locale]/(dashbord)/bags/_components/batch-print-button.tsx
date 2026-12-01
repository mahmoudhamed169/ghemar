"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getBatchCodesAction } from "@/shared/lib/actions/bags/manage-codes";
import { CodeKind } from "@/shared/lib/types/bags/batch";
import BarcodeBulkPrintModal from "./barcode-bulk-print-modal";

interface BatchPrintButtonProps {
  batchId: string;
  type: CodeKind;
  unusedCount: number;
  count: number;
}

// Reprint a saved batch: all of it, or only the codes nobody used yet
export default function BatchPrintButton({ batchId, type, unusedCount, count }: BatchPrintButtonProps) {
  const [codes, setCodes] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [onlyUnused, setOnlyUnused] = useState(false);
  const [isPending, startTransition] = useTransition();

  const load = (unused: boolean) => {
    startTransition(async () => {
      try {
        const list = await getBatchCodesAction(batchId, type, unused);
        if (!list.length) {
          toast.error("لا توجد أكواد للطباعة في هذه الدفعة");
          return;
        }
        setCodes(list.map((c) => c.code));
        setOnlyUnused(unused);
        setOpen(true);
      } catch {
        toast.error("تعذر تحميل أكواد الدفعة");
      }
    });
  };

  const what = type === "package" ? "كود تفعيل" : "باركود";

  return (
    <>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button
            size="sm"
            disabled={isPending}
            className="gap-1.5 text-sm bg-[#0C6175] text-white hover:bg-[#0C6175]/90"
          >
            {isPending ? <Loader2 size={14} className="animate-spin" /> : <Printer size={14} />}
            إعادة طباعة
            <ChevronDown size={14} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => load(false)}>
            الدفعة كاملة ({count})
          </DropdownMenuItem>
          <DropdownMenuItem disabled={unusedCount === 0} onClick={() => load(true)}>
            غير المستخدم فقط ({unusedCount})
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <BarcodeBulkPrintModal
        open={open}
        onClose={() => setOpen(false)}
        barcodes={codes}
        type={type}
        heading="إعادة طباعة الدفعة"
        message={`${codes.length} ${what}${onlyUnused ? " غير مستخدم" : ""} جاهز للطباعة`}
      />
    </>
  );
}
