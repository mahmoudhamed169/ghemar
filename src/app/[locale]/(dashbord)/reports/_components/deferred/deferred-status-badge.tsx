import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** «غير مدفوعة» (amber) or «مدفوعة» (green), + «يدوياً» when marked paid by hand */
export default function DeferredStatusBadge({
  status,
  paidVia,
  className,
}: {
  status: "unpaid" | "paid";
  paidVia?: "link" | "manual";
  className?: string;
}) {
  const t = useTranslations("Reports.deferred");
  const unpaid = status === "unpaid";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        unpaid ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700",
        className,
      )}
    >
      {unpaid ? t("unpaid") : t("paid")}
      {!unpaid && paidVia === "manual" && <span className="opacity-75">· {t("manually")}</span>}
    </span>
  );
}
