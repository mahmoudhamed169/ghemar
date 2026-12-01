"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteUnusedAction } from "@/shared/lib/actions/bags/manage-codes";
import { CodeKind } from "@/shared/lib/types/bags/batch";

interface DeleteUnusedButtonProps {
  type: CodeKind;
  /** one code (by id) — or a whole batch with batchId */
  ids?: string[];
  batchId?: string;
  /** how many unused codes will go, shown in the confirmation */
  unusedCount?: number;
  label?: string;
  compact?: boolean;
}

// Deletes only codes that were never used; used ones are kept by the server
export default function DeleteUnusedButton({
  type,
  ids,
  batchId,
  unusedCount,
  label = "حذف",
  compact,
}: DeleteUnusedButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const what = type === "package" ? "كود تفعيل" : "باركود";
  const description = batchId
    ? `سيتم حذف ${unusedCount ?? ""} ${what} غير مستخدم من هذه الدفعة. الأكواد المستخدمة ستبقى كما هي.`
    : `سيتم حذف هذا ال${what} نهائياً. لا يمكن التراجع عن هذا.`;

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const { deleted, skipped } = await deleteUnusedAction({ type, ids, batchId });
        if (deleted === 0) {
          toast.error("لم يتم حذف أي كود — الأكواد المحددة مستخدمة بالفعل");
        } else {
          toast.success(
            skipped > 0
              ? `تم حذف ${deleted} — وتم الإبقاء على ${skipped} مستخدم`
              : `تم حذف ${deleted} ${what} غير مستخدم`,
          );
        }
        setOpen(false);
        router.refresh();
      } catch (err) {
        toast.error(
          err instanceof Error && err.message === "forbidden"
            ? "الحذف متاح للأدمن العام فقط"
            : "حدث خطأ أثناء الحذف",
        );
      }
    });
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-1.5 text-sm border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
        title={label}
      >
        <Trash2 size={14} />
        {!compact && label}
      </Button>

      <Dialog open={open} onOpenChange={(v) => !isPending && setOpen(v)}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl p-7" dir="rtl">
          <DialogHeader>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <DialogTitle className="text-lg font-bold text-[#000709]">
                {batchId ? "حذف غير المستخدم من الدفعة" : `حذف ال${what}`}
              </DialogTitle>
            </div>
          </DialogHeader>

          <p className="text-sm text-gray-600 text-center leading-relaxed">{description}</p>

          <div className="flex gap-3 mt-3">
            <Button
              onClick={handleDelete}
              disabled={isPending}
              className="flex-1 h-11 bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "حذف"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
              className="flex-1 h-11 rounded-xl"
            >
              إلغاء
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
