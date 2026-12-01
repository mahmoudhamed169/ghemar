import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { getTranslations } from "next-intl/server";
import { Bag } from "@/shared/lib/types/bags/bag";
import BagStatusBadge from "./bag-status-badge";
import BagReplaceButton from "./bag-replace-button";
import BagDetailsButton from "./bag-details-button";
import DeleteUnusedButton from "./delete-unused-button";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";

function formatDate(dateStr: string) {
  const date = formatRiyadhDate(dateStr, "ar-SA") ?? "";
  const time = formatRiyadhTime(dateStr, "ar-SA") ?? "";
  return { date, time };
}

interface BarcodeTableBodyProps {
  bags: Bag[];
}

export default async function BarcodeTableBody({ bags }: BarcodeTableBodyProps) {
  const t = await getTranslations("Bags.table");

  if (!bags?.length) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={9} className="text-center py-16 text-gray-400">
            {t("empty")}
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }

  return (
    <TableBody>
      {bags.map((bag) => {
        const { date, time } = formatDate(bag.createdAt);
        const used = bag.usedAt ? formatDate(bag.usedAt) : null;
        const printed = bag.lastPrintedAt ? formatDate(bag.lastPrintedAt) : null;
        const isUnused = bag.status === "generated" && !bag.assignedTo && !bag.usedAt;
        return (
        <TableRow
          key={bag._id}
          className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
        >
          {/* Barcode */}
          <TableCell className="text-center font-mono font-medium text-sm tracking-wider">
            {bag.barcode}
          </TableCell>

          {/* Status */}
          <TableCell className="text-center">
            <BagStatusBadge status={bag.status} />
          </TableCell>

          {/* Client */}
          <TableCell className="text-center">
            {bag.assignedTo ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-medium text-sm">{bag.assignedTo.name}</span>
                <span className="text-xs text-gray-400">{bag.assignedTo.phone}</span>
              </div>
            ) : (
              <span className="text-gray-300 text-sm">—</span>
            )}
          </TableCell>

          {/* Driver */}
          <TableCell className="text-center">
            {bag.currentOrderId?.driver ? (
              <span className="font-medium text-sm">
                {bag.currentOrderId.driver.name}
              </span>
            ) : (
              <span className="text-gray-300 text-sm">—</span>
            )}
          </TableCell>

          {/* Order */}
          <TableCell className="text-center">
            {bag.currentOrderId ? (
              <span className="font-mono text-xs text-[#0C6175] font-medium">
                {bag.currentOrderId.orderNumber}
              </span>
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
            {bag.printCount ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-sm text-gray-700">{bag.printCount} مرة</span>
                {printed && <span className="text-xs text-gray-400">{printed.date}</span>}
              </div>
            ) : (
              <span className="text-xs text-gray-400">لم يُطبع</span>
            )}
          </TableCell>

          {/* Actions */}
          <TableCell className="text-center">
            <div className="flex items-center justify-center gap-2">
              <BagReplaceButton bagId={bag._id} barcode={bag.barcode} />
              <BagDetailsButton bag={bag} />
              {isUnused && <DeleteUnusedButton type="single" ids={[bag._id]} compact label="حذف الباركود" />}
            </div>
          </TableCell>
        </TableRow>
        );
      })}
    </TableBody>
  );
}