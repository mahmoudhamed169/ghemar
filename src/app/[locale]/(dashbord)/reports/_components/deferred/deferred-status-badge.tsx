import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** «غير مدفوعة» (amber), «مدفوعة» (green, + «يدوياً» when marked by hand) or «ملغاة» (gray) */
export default function DeferredStatusBadge({
  status,
  paidVia,
  className,
}: {
  status: "unpaid" | "paid" | "cancelled";
  paidVia?: "link" | "manual";
  className?: string;
}) {
  const t = useTranslations("Reports.deferred");
  const unpaid = status === "unpaid";
  if (status === "cancelled") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap bg-gray-200 text-gray-600 line-through decoration-gray-400/60",
          className,
        )}
      >
        {t("cancelled")}
      </span>
    );
  }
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
