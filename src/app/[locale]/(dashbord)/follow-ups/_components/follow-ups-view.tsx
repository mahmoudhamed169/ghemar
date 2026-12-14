"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import BranchSelect from "@/shared/components/branch-select";
import Pagination from "@/shared/components/pagination";
import SearchBox from "@/shared/components/search-box";
import { useFollowUps, useFollowUpsCount } from "@/shared/lib/hooks/follow-ups/use-follow-ups";
import { useIsSuperAdmin } from "@/shared/lib/hooks/use-is-super-admin";
import { parsePage, useUrlParams } from "@/shared/lib/hooks/use-url-params";
import {
  FOLLOW_UP_FILTERS,
  FOLLOW_UP_REASONS,
  FollowUpFilter,
  FollowUpReason,
} from "@/shared/lib/types/follow-ups/follow-up";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { LoadError } from "../../analytics/_components/analytics-filters";
import FollowUpRow from "./follow-up-row";
import FollowUpsResult from "./follow-ups-result";

export default function FollowUpsView() {
  const t = useTranslations("FollowUps");
  const locale = useLocale();
  const isSuperAdmin = useIsSuperAdmin();
  const { searchParams, setParams } = useUrlParams();

  const rawStatus = searchParams.get("status") as FollowUpFilter;
  const status = FOLLOW_UP_FILTERS.includes(rawStatus) ? rawStatus : "open";
  const rawReason = searchParams.get("reason") as FollowUpReason;
  const reason = FOLLOW_UP_REASONS.includes(rawReason) ? rawReason : undefined;
  const search = searchParams.get("search") ?? "";
  const branchId = searchParams.get("branchId") ?? "";
  const page = parsePage(searchParams.get("page"));
  const scope = branchId ? { branchId } : {};

  const { data: count } = useFollowUpsCount(scope);
  const { data, isLoading, isFetching, isError, error, refetch, isPlaceholderData } = useFollowUps({
    ...scope,
    status,
    ...(reason && { reason }),
    ...(search && { search }),
    page,
    limit: 20,
  });
  const rows = data?.data ?? [];
  const pages = data?.pagination.pages ?? 0;

  // the last client of the last page was handled: go back to the page that is last now
  const lastPage = Math.max(1, pages);
  const pastTheEnd = !!data && !isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (pastTheEnd) setParams({ page: lastPage > 1 ? lastPage : null });
  }, [pastTheEnd, lastPage, setParams]);

  const tabs: { key: FollowUpReason | null; label: string; count?: number }[] = [
    { key: null, label: t("allReasons"), count: count?.open },
    ...FOLLOW_UP_REASONS.map((key) => ({
      key,
      label: t(`reasons.${key}`),
      count: count?.byReason[key],
    })),
  ];

  return (
    <div className="space-y-4">
      <FollowUpsResult scope={scope} />

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={t("reason")}>
          {tabs.map(({ key, label, count: waiting }) => {
            const active = reason === (key ?? undefined);
            return (
              <button
                key={key ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setParams({ reason: key, page: null })}
                className={`h-11 shrink-0 inline-flex items-center gap-2 px-4 rounded-lg border text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#0C6175] border-[#0C6175] text-white"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {label}
                {waiting !== undefined && (
                  <span
                    title={t("waiting")}
                    className={`min-w-6 px-1.5 py-0.5 rounded-full text-xs tabular-nums ${active ? "bg-white/20" : "bg-gray-100 text-gray-700"}`}
                  >
                    {formatNumber(waiting, locale)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row flex-wrap gap-3 lg:items-end">
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-gray-700">{t("status")}</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("status")}>
              {FOLLOW_UP_FILTERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={status === key}
                  onClick={() => setParams({ status: key === "open" ? null : key, page: null })}
                  className={`h-11 px-3.5 rounded-lg border text-sm font-medium transition-colors ${
                    status === key
                      ? "bg-gray-900 border-gray-900 text-white"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {t(`statuses.${key}`)}
                </button>
              ))}
            </div>
          </div>
          {isSuperAdmin && (
            <BranchSelect
              value={branchId}
              onChange={(value) => setParams({ branchId: value, page: null })}
            />
          )}
          <SearchBox
            defaultValue={search}
            placeholder={t("search")}
            onSearch={(value) => setParams({ search: value, page: null })}
            className="w-full lg:w-72 lg:ms-auto"
          />
        </div>
      </div>

      {isError && <LoadError message={error.message} onRetry={() => refetch()} />}

      {isLoading && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      )}

      {data && (
        <div className="relative">
          {isFetching && (
            <Loader2 size={18} className="absolute -top-1 end-1 z-10 animate-spin text-[#0C6175]" />
          )}
          {rows.length ? (
            <ul className={`space-y-3 ${isPlaceholderData ? "opacity-60" : ""}`}>
              {rows.map((followUp) => (
                <FollowUpRow key={followUp._id} followUp={followUp} />
              ))}
            </ul>
          ) : (
            <p className="bg-white rounded-2xl border border-gray-100 py-14 text-center text-sm text-gray-500">
              {t(search ? "emptySearch" : "empty")}
            </p>
          )}
          {pages > 1 && (
            <Pagination
              currentPage={Math.min(page, pages)}
              totalPages={pages}
              onPageChange={(next) => setParams({ page: next })}
            />
          )}
        </div>
      )}
    </div>
  );
}
