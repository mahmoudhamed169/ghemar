import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Pagination from "@/shared/components/pagination";
import { getPackageSubscribers } from "@/shared/lib/services/packages/get-package-sales";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import SubscribersFilter from "./_components/subscribers-filter";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}

const HEADER_KEYS = ["client", "purchasedAt", "expiresAt", "method", "amount", "usedBags", "status"] as const;

// Clients who bought one package: one row per purchase, newest first
export default async function PackageSubscribersPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const sp = await searchParams;
  const t = await getTranslations("Packages.subscribers");
  const locale = await getLocale();
  const isAr = locale === "ar";
  const dateLocale = isAr ? "ar-SA" : "en-GB";

  const page = Number(sp.page) || 1;
  const status = sp.status === "active" || sp.status === "expired" ? sp.status : undefined;

  let result;
  try {
    result = await getPackageSubscribers(id, { page, limit: 10, search: sp.search || undefined, status });
  } catch (error) {
    if (error instanceof Error && error.message === "not-found") notFound();
    throw error;
  }

  const { data: subscribers, pagination } = result;
  const pkg = pagination.package;
  const pkgName = (isAr ? pkg.nameAr : pkg.name) || pkg.nameAr || pkg.name || "";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0C6175]/10 flex items-center justify-center">
            <Users className="w-5 h-5 text-[#0C6175]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#000709]">{t("title", { name: pkgName })}</h2>
            <p className="text-sm text-gray-500">{t("summary", { count: pagination.total })}</p>
          </div>
        </div>
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-sm text-[#0C6175] hover:underline"
        >
          <ArrowRight className="w-4 h-4 ltr:rotate-180" />
          {t("back")}
        </Link>
      </div>

      <SubscribersFilter />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden p-5 space-y-4">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="h-15">
                {HEADER_KEYS.map((key) => (
                  <TableHead key={key} className="text-center font-semibold text-[#6A7282]">
                    {t(`headers.${key}`)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscribers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={HEADER_KEYS.length} className="text-center py-16 text-gray-400">
                    {t("empty")}
                  </TableCell>
                </TableRow>
              ) : (
                subscribers.map((s) => (
                  <TableRow key={s._id} className="hover:bg-gray-50 h-20 text-[#000709] border-b border-gray-100">
                    <TableCell className="text-center">
                      {s.user ? (
                        <Link
                          href={`/customers/${s.user._id}/orders`}
                          className="flex flex-col items-center gap-0.5 hover:underline"
                        >
                          <span className="font-medium text-sm">{s.user.name || "—"}</span>
                          <span className="text-xs text-gray-400" dir="ltr">
                            {s.user.phone}
                            {s.user.clientCode ? ` · ${s.user.clientCode}` : ""}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-sm text-gray-700">{formatRiyadhDate(s.purchasedAt, dateLocale)}</span>
                        <span className="text-xs text-gray-400">{formatRiyadhTime(s.purchasedAt, dateLocale)}</span>
                      </div>
                    </TableCell>

                    <TableCell className="text-center text-sm text-gray-700">
                      {formatRiyadhDate(s.expiresAt, dateLocale)}
                    </TableCell>

                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-sm">{t(`methods.${s.method}`)}</span>
                        {s.method === "supermarket" && s.activationCode && (
                          <span className="font-mono text-xs text-gray-400" dir="ltr">{s.activationCode}</span>
                        )}
                        {s.method === "admin_manual" && s.activatedBy?.name && (
                          <span className="text-xs text-gray-400">{t("by", { name: s.activatedBy.name })}</span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-center text-sm font-medium tabular-nums">
                      {(s.amount ?? 0).toLocaleString(dateLocale, { maximumFractionDigits: 2 })}
                    </TableCell>

                    <TableCell className="text-center text-sm tabular-nums">
                      {(s.usedBags ?? 0)} / {pkg.bagCount}
                    </TableCell>

                    <TableCell className="text-center">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          s.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {s.isActive ? t("statusActive") : t("statusExpired")}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Pagination currentPage={pagination.page} totalPages={pagination.pages} />
      </div>
    </div>
  );
}
