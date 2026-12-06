import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { getTranslations } from "next-intl/server";
import CodeStatusBadge from "./code-status-badge";
import ActiveToggle from "./active-toggle";
import EditCodeButton from "./edit-discount-code/edit-code-button";
import DeleteCodeButton from "./delete-discount-code/delete-code-button";
import { getPromoCodes } from "@/shared/lib/services/promocode/get-promo-codes";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { refId } from "@/shared/lib/types/promocode/promo-codes";

function formatExpiryDate(dateStr: string, locale: string): string {
  return (
    formatRiyadhDate(dateStr, locale === "ar" ? "ar-SA" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }) ?? dateStr
  );
}

function formatDiscountValue(
  type: "percentage" | "fixed",
  value: number,
): string {
  return type === "percentage" ? `${value}%` : `${value} ﷼`;
}

export default async function CodesTableBody() {
  const t = await getTranslations("PromoCodes.table");
  const { data: codes } = await getPromoCodes();

  if (!codes?.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={11} className="text-center py-16 text-gray-400">
            {t("empty")}
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }

  return (
    <TableBody>
      {codes.map((code, index) => (
        <TableRow
          key={code._id}
          className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
        >
          <TableCell className="text-center text-sm text-gray-500">
            {index + 1}
          </TableCell>
          <TableCell className="text-center font-medium text-xs text-gray-400">
            {code._id.slice(-6).toUpperCase()}
          </TableCell>
          <TableCell className="text-center font-semibold tracking-widest">
            {code.code}
          </TableCell>
          <TableCell className="text-center font-medium">
            {formatDiscountValue(code.discountType, code.discountValue)}
          </TableCell>
          <TableCell className="text-center text-gray-600">
            {/* the code's total use limit; none = unlimited */}
            {code.maxUsage ? `${code.maxUsage} ${t("usageUnit")}` : t("unlimited")}
          </TableCell>
          <TableCell className="text-center text-gray-600 text-sm whitespace-nowrap">
            {code.maxUsagePerUser === 0
              ? t("perUserUnlimited")
              : t("perUser", { count: code.maxUsagePerUser ?? 1 })}
          </TableCell>
          <TableCell className="text-center text-gray-600">
            {code.currentUsage}
          </TableCell>
          <TableCell className="text-center">
            {code.applicablePackages?.length ? (
              <div className="flex flex-wrap justify-center gap-1 max-w-48 mx-auto">
                {code.applicablePackages.map((p) => (
                  <span
                    key={refId(p)}
                    className="inline-flex px-2 py-0.5 rounded-md bg-[#0C6175]/8 text-[#0C6175] text-xs"
                  >
                    {typeof p === "string" ? p.slice(-6) : p.name || refId(p).slice(-6)}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-gray-400">{t("allPackages")}</span>
            )}
          </TableCell>
          <TableCell className="text-center text-gray-600">
            {formatExpiryDate(code.expiryDate, "ar")}
          </TableCell>
          <TableCell className="text-center">
            <CodeStatusBadge status={code.isActive ? "نشط" : "موقوف"} />
          </TableCell>
          <TableCell className="text-center">
            <div className="flex items-center justify-center gap-2">
              <EditCodeButton promoCode={code} />
              <ActiveToggle id={code._id} isActive={code.isActive} />
              <DeleteCodeButton promoCode={code} />
            </div>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  );
}
