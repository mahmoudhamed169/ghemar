import Link from "next/link";
import { Package, Tag } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getBatches } from "@/shared/lib/services/bags/get-batches";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { getTranslations } from "next-intl/server";
import BatchPrintButton from "./batch-print-button";
import DeleteUnusedButton from "./delete-unused-button";
import EditCodeRulesButton from "./edit-code-rules-button";

const HEADERS = [
  "الدفعة",
  "النوع",
  "تاريخ الإنشاء",
  "العدد",
  "مستخدم",
  "غير مستخدم",
  "الطباعة",
  "الإجراءات",
];

// Every generation run is kept here so it can be printed again later
export default async function BatchesTable() {
  const batches = await getBatches();
  const t = await getTranslations("Bags.codes");

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden p-5 space-y-4">
      <p className="text-sm text-gray-500">
        كل مرة تنشئ فيها باركودات أو أكواد تفعيل تُحفظ هنا كدفعة، ويمكنك طباعتها مجددًا في أي وقت أو حذف غير المستخدم منها.
      </p>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="h-15">
              {HEADERS.map((h) => (
                <TableHead key={h} className="text-center font-semibold text-[#6A7282]">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {batches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={HEADERS.length} className="text-center py-16 text-gray-400">
                  لا توجد دفعات محفوظة
                </TableCell>
              </TableRow>
            ) : (
              batches.map((b) => {
                const created = {
                  date: formatRiyadhDate(b.createdAt, "ar-SA") ?? "",
                  time: formatRiyadhTime(b.createdAt, "ar-SA") ?? "",
                };
                const isPackage = b.type === "package";
                // package batches: every package of the batch (older ones: packageId only)
                const packages = b.packageIds?.length
                  ? b.packageIds
                  : b.packageId?._id
                    ? [{ _id: b.packageId._id, name: b.packageId.name ?? "", nameAr: b.packageId.nameAr }]
                    : [];
                const maxUses = b.maxUses ?? 1;
                const maxUsesPerUser = b.maxUsesPerUser ?? 1;
                const listHref = isPackage
                  ? `?type=package${b.packageId?._id ? `&packageId=${b.packageId._id}` : ""}`
                  : `?type=single&batchId=${encodeURIComponent(b.batchId)}`;

                return (
                  <TableRow
                    key={`${b.type}-${b.batchId}`}
                    className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100"
                  >
                    <TableCell className="text-center">
                      <Link
                        href={listHref}
                        className="font-mono text-xs text-[#0C6175] hover:underline"
                        dir="ltr"
                      >
                        {b.batchId}
                      </Link>
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="inline-flex items-center gap-1 text-sm">
                          {isPackage ? <Package size={14} /> : <Tag size={14} />}
                          {isPackage ? "أكواد باكيج" : "باركود فردي"}
                        </span>
                        {isPackage && packages.length > 0 && (
                          <div className="flex flex-wrap justify-center gap-1 max-w-56">
                            {packages.map((p) => (
                              <span
                                key={p._id}
                                className="inline-flex px-2 py-0.5 rounded-md bg-[#0C6175]/8 text-[#0C6175] text-xs"
                              >
                                {p.nameAr || p.name}
                              </span>
                            ))}
                          </div>
                        )}
                        {isPackage && (
                          <span className="text-[11px] text-gray-400">
                            {t("limitPerCode", { max: maxUses === 0 ? t("unlimitedShort") : maxUses })}
                            {" · "}
                            {maxUsesPerUser === 0
                              ? t("perUserUnlimited")
                              : t("perUser", { count: maxUsesPerUser })}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-sm text-gray-700">{created.date}</span>
                        <span className="text-xs text-gray-400">{created.time}</span>
                      </div>
                    </TableCell>

                    <TableCell className="text-center font-medium">{b.count}</TableCell>

                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                          {b.usedCount}
                        </span>
                        {isPackage && (b.useCount ?? 0) > b.usedCount && (
                          <span className="text-[11px] text-gray-400">
                            {t("usesTotal", { used: b.useCount ?? 0 })}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">
                        {b.unusedCount}
                      </span>
                    </TableCell>

                    <TableCell className="text-center">
                      {b.lastPrintedAt ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-sm text-gray-700">
                            {b.printedCount} من {b.count}
                          </span>
                          <span className="text-xs text-gray-400">
                            آخر طباعة {formatRiyadhDate(b.lastPrintedAt, "ar-SA")}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">لم تُطبع</span>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <BatchPrintButton
                          batchId={b.batchId}
                          type={b.type}
                          count={b.count}
                          unusedCount={b.unusedCount}
                        />
                        {isPackage && (
                          <EditCodeRulesButton
                            target={{ kind: "batch", batchId: b.batchId, count: b.count }}
                            initial={{
                              packageIds: packages.map((p) => p._id),
                              maxUses,
                              maxUsesPerUser,
                            }}
                            knownPackages={packages}
                          />
                        )}
                        {b.unusedCount > 0 && (
                          <DeleteUnusedButton
                            type={b.type}
                            batchId={b.batchId}
                            unusedCount={b.unusedCount}
                            label="حذف غير المستخدم"
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
