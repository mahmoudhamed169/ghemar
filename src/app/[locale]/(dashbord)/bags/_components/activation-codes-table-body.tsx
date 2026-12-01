import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { ActivationCode } from "@/shared/lib/types/bags/activation-code";
import ActivationCodePrintButton from "./activation-code-print-button";
import DeleteUnusedButton from "./delete-unused-button";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";

function formatDate(dateStr: string) {
  const date = formatRiyadhDate(dateStr, "ar-SA") ?? "";
  const time = formatRiyadhTime(dateStr, "ar-SA") ?? "";
  return { date, time };
}

interface ActivationCodesTableBodyProps {
  codes: ActivationCode[];
}

export default function ActivationCodesTableBody({
  codes,
}: ActivationCodesTableBodyProps) {
  if (!codes?.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={9} className="text-center py-16 text-gray-400">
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
        return (
        <TableRow
          key={item._id}
          className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
        >
          {/* Code */}
          <TableCell className="text-center font-mono font-medium text-sm tracking-wider">
            {item.code}
          </TableCell>

          {/* Package */}
          <TableCell className="text-center text-sm">
            {item.packageId?.name ?? "—"}
          </TableCell>

          {/* Status */}
          <TableCell className="text-center">
            <span
              className={
                item.isUsed
                  ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600"
                  : "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700"
              }
            >
              {item.isUsed ? "مستخدم" : "متاح"}
            </span>
          </TableCell>

          {/* Created By */}
          <TableCell className="text-center text-sm text-gray-600">
            {item.createdBy?.name ?? "—"}
          </TableCell>

          {/* Used By */}
          <TableCell className="text-center">
            {item.usedBy ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-medium text-sm">{item.usedBy.name}</span>
                <span className="text-xs text-gray-400">{item.usedBy.phone}</span>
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
              {!item.isUsed && (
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
