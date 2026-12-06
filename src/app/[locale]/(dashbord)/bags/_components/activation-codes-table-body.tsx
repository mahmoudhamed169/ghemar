import { getTranslations } from "next-intl/server";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import {
  ActivationCode,
  codePackages,
  codeRules,
  codeUseCount,
} from "@/shared/lib/types/bags/activation-code";
import ActivationCodePrintButton from "./activation-code-print-button";
import CodeUsagesButton from "./code-usages-button";
import DeleteUnusedButton from "./delete-unused-button";
import EditCodeRulesButton from "./edit-code-rules-button";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";

function formatDate(dateStr: string) {
  const date = formatRiyadhDate(dateStr, "ar-SA") ?? "";
  const time = formatRiyadhTime(dateStr, "ar-SA") ?? "";
  return { date, time };
}

interface ActivationCodesTableBodyProps {
  codes: ActivationCode[];
}

const STATUS_STYLE = {
  full: "bg-gray-100 text-gray-600",
  partial: "bg-amber-50 text-amber-700",
  available: "bg-green-100 text-green-700",
} as const;

export default async function ActivationCodesTableBody({
  codes,
}: ActivationCodesTableBodyProps) {
  const t = await getTranslations("Bags.codes");

  if (!codes?.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={10} className="text-center py-16 text-gray-400">
            لا توجد أكواد تفعيل
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }

  return (
    <TableBody>
      {codes.map((item) => {
        const { date, time } = formatDate(item.createdAt);
        const used = item.usedAt ? formatDate(item.usedAt) : null;
        const printed = item.lastPrintedAt ? formatDate(item.lastPrintedAt) : null;
        const packages = codePackages(item);
        const rules = codeRules(item);
        const useCount = codeUseCount(item);
        const status = item.isUsed ? "full" : useCount > 0 ? "partial" : "available";
        const statusLabel = {
          full: t("statusFull"),
          partial: t("statusPartial"),
          available: t("statusAvailable"),
        }[status];
        const firstClient = item.usedBy ?? item.usages?.[0]?.userId ?? null;
        return (
        <TableRow
          key={item._id}
          className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
        >
          {/* Code */}
          <TableCell className="text-center font-mono font-medium text-sm tracking-wider">
            {item.code}
          </TableCell>

          {/* Packages */}
          <TableCell className="text-center text-sm">
            {packages.length ? (
              <div className="flex flex-wrap items-center justify-center gap-1 max-w-56 mx-auto">
                {packages.map((p) => (
                  <span
                    key={p._id}
                    className="inline-flex px-2 py-0.5 rounded-md bg-[#0C6175]/8 text-[#0C6175] text-xs"
                  >
                    {p.nameAr || p.name}
                  </span>
                ))}
              </div>
            ) : (
              "—"
            )}
          </TableCell>

          {/* Usage */}
          <TableCell className="text-center">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm font-medium tabular-nums" dir="ltr">
                {useCount} / {rules.maxUses === 0 ? "∞" : rules.maxUses}
              </span>
              <span className="text-xs text-gray-400">
                {rules.maxUsesPerUser === 0
                  ? t("perUserUnlimited")
                  : t("perUser", { count: rules.maxUsesPerUser })}
              </span>
            </div>
          </TableCell>

          {/* Status */}
          <TableCell className="text-center">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}
            >
              {statusLabel}
            </span>
          </TableCell>

          {/* Created By */}
          <TableCell className="text-center text-sm text-gray-600">
            {item.createdBy?.name ?? "—"}
          </TableCell>

          {/* Used By */}
          <TableCell className="text-center">
            {firstClient ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-medium text-sm">{firstClient.name}</span>
                <span className="text-xs text-gray-400">{firstClient.phone}</span>
                {(item.usages?.length ?? 0) > 1 && (
                  <CodeUsagesButton code={item.code} usages={item.usages!} />
                )}
              </div>
            ) : (
              <span className="text-gray-300 text-sm">—</span>
            )}
          </TableCell>

          {/* Created At */}
          <TableCell className="text-center">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm text-gray-700">{date}</span>
              <span className="text-xs text-gray-400">{time}</span>
            </div>
          </TableCell>

          {/* Used At */}
          <TableCell className="text-center">
            {used ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-sm text-gray-700">{used.date}</span>
                <span className="text-xs text-gray-400">{used.time}</span>
              </div>
            ) : (
              <span className="text-xs text-gray-400">لم يُستخدم</span>
            )}
          </TableCell>

          {/* Printed */}
          <TableCell className="text-center">
            {item.printCount ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-sm text-gray-700">{item.printCount} مرة</span>
                {printed && <span className="text-xs text-gray-400">{printed.date}</span>}
              </div>
            ) : (
              <span className="text-xs text-gray-400">لم يُطبع</span>
            )}
          </TableCell>

          {/* Actions */}
          <TableCell className="text-center">
            <div className="flex items-center justify-center gap-2">
              <ActivationCodePrintButton code={item.code} />
              <EditCodeRulesButton
                target={{ kind: "code", id: item._id, code: item.code, useCount }}
                initial={rules}
                knownPackages={packages}
                compact
              />
              {useCount === 0 && (
                <DeleteUnusedButton type="package" ids={[item._id]} compact label="حذف الكود" />
              )}
            </div>
          </TableCell>
        </TableRow>
        );
      })}
    </TableBody>
  );
}
