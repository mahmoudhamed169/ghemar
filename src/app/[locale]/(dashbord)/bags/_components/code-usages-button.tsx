"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ActivationCodeUsage } from "@/shared/lib/types/bags/activation-code";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";

interface CodeUsagesButtonProps {
  code: string;
  usages: ActivationCodeUsage[];
}

// "+n" link under the first client: lists every use of a multi-use code
export default function CodeUsagesButton({ code, usages }: CodeUsagesButtonProps) {
  const t = useTranslations("Bags.codes");
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-medium text-[#0C6175] hover:underline cursor-pointer"
      >
        {t("moreUsages", { count: usages.length - 1 })}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[85dvh] flex flex-col rounded-2xl p-5" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-right mt-2">{t("usagesTitle", { code })}</DialogTitle>
            <p className="text-xs text-muted-foreground text-right">
              {t("usagesSummary", { count: usages.length })}
            </p>
          </DialogHeader>

          <div className="overflow-y-auto -mx-1 px-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 border-b">
                  <th className="py-2 text-right font-medium">{t("usageClient")}</th>
                  <th className="py-2 text-center font-medium">{t("usagePackage")}</th>
                  <th className="py-2 text-left font-medium">{t("usageDate")}</th>
                </tr>
              </thead>
              <tbody>
                {usages.map((u, i) => (
                  <tr key={u._id ?? i} className="border-b border-gray-100 last:border-0">
                    <td className="py-2.5 text-right">
                      <div className="flex flex-col">
                        <span className="font-medium">{u.userId?.name || "—"}</span>
                        {u.userId?.phone && (
                          <span className="text-xs text-gray-400" dir="ltr">{u.userId.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 text-center">
                      {u.packageId?.nameAr || u.packageId?.name || "—"}
                    </td>
                    <td className="py-2.5 text-left">
                      <div className="flex flex-col items-end">
                        <span>{formatRiyadhDate(u.usedAt, "ar-SA")}</span>
                        <span className="text-xs text-gray-400">{formatRiyadhTime(u.usedAt, "ar-SA")}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
