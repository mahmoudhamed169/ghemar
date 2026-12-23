"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Pagination from "@/shared/components/pagination";
import SearchBox from "@/shared/components/search-box";
import { useQuickBookings } from "@/shared/lib/hooks/quick-bookings/use-quick-bookings";
import { parsePage, useUrlParams } from "@/shared/lib/hooks/use-url-params";
import {
  QUICK_BOOKING_FILTERS,
  QUICK_BOOKING_SOURCES,
  QUICK_BOOKINGS_PAGE_SIZE,
  QuickBookingFilter,
} from "@/shared/lib/types/quick-bookings/quick-booking";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { rangeError } from "@/shared/lib/utils/report-period";
import { riyadhToday } from "@/shared/lib/utils/tracking-math";
import { Field, LoadError } from "../../analytics/_components/analytics-filters";
import BookingRow from "./booking-row";
import RangeFilter from "./range-filter";
import ReportSection from "./report-section";

const COLUMNS = ["reference", "name", "phone", "source", "whatsapp", "status", "note", "handledBy"] as const;

export default function QuickBookingsView() {
  const t = useTranslations("QuickBookings");
  const locale = useLocale();
  const { searchParams, setParams } = useUrlParams();

  // the period defaults to today (Riyadh); a wrong one in the URL too
  const today = riyadhToday();
  const rawFrom = searchParams.get("from") ?? "";
  const rawTo = searchParams.get("to") ?? "";
  const range = rangeError(rawFrom, rawTo) ? { from: today, to: today } : { from: rawFrom, to: rawTo };

  const rawStatus = searchParams.get("status") as QuickBookingFilter;
  const status = QUICK_BOOKING_FILTERS.includes(rawStatus) ? rawStatus : "all";
  const source = searchParams.get("source") ?? "";
  const search = searchParams.get("search") ?? "";
  const page = parsePage(searchParams.get("page"));

  const { data, isLoading, isFetching, isError, error, refetch, isPlaceholderData } = useQuickBookings({
    ...range,
    status,
    ...(source && { source }),
    ...(search && { search }),
    page,
    limit: QUICK_BOOKINGS_PAGE_SIZE,
  });
  const rows = data?.data ?? [];
  const pages = data?.pagination.pages ?? 0;

  // a filter left the page past the end: go back to the last one
  const lastPage = Math.max(1, pages);
  const pastTheEnd = !!data && !isPlaceholderData && page > lastPage;
  useEffect(() => {
    if (pastTheEnd) setParams({ page: lastPage > 1 ? lastPage : null });
  }, [pastTheEnd, lastPage, setParams]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <RangeFilter
          value={range}
          today={today}
          onChange={({ from, to }) =>
            setParams({
              // today is the default: keep the URL clean
              from: from === today && to === today ? null : from,
              to: from === today && to === today ? null : to,
              page: null,
            })
          }
        />
      </div>

      <ReportSection range={range} />

      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#000709] flex items-center gap-2">
            {t("table.title")}
            {data && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 tabular-nums">
                {formatNumber(data.pagination.total, locale)}
              </span>
            )}
            {isFetching && data && <Loader2 size={16} className="animate-spin text-[#0C6175]" />}
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row flex-wrap gap-3 lg:items-end">
          <Field label={t("table.status")}>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("table.status")}>
              {QUICK_BOOKING_FILTERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={status === key}
                  onClick={() => setParams({ status: key === "all" ? null : key, page: null })}
                  className={`h-11 px-3.5 rounded-lg border text-sm font-medium transition-colors ${
                    status === key
                      ? "bg-gray-900 border-gray-900 text-white"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {key === "all" ? t("table.allStatuses") : t(`statuses.${key}`)}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t("report.source")}>
            <select
              value={source}
              aria-label={t("report.source")}
              onChange={(e) => setParams({ source: e.target.value, page: null })}
              className="h-11 w-full sm:w-52 rounded-lg border border-gray-200 bg-white px-3 text-sm"
            >
              <option value="">{t("table.allSources")}</option>
              {QUICK_BOOKING_SOURCES.map((key) => (
                <option key={key} value={key}>
                  {t(`sources.${key}`)}
                </option>
              ))}
              {/* a source from the URL that has no name stays selectable */}
              {source && !(QUICK_BOOKING_SOURCES as readonly string[]).includes(source) && (
                <option value={source}>{source}</option>
              )}
            </select>
          </Field>
          <SearchBox
            defaultValue={search}
            placeholder={t("table.search")}
            onSearch={(value) => setParams({ search: value, page: null })}
            className="w-full lg:w-80 lg:ms-auto"
          />
        </div>

        {isError && <LoadError message={error.message} onRetry={() => refetch()} />}

        {isLoading && <div className="h-48 rounded-xl bg-gray-50 animate-pulse" />}

        {data &&
          (rows.length ? (
            <div className={`overflow-x-auto ${isPlaceholderData ? "opacity-60" : ""}`}>
              <Table className="min-w-[1100px]">
                <TableHeader>
                  <TableRow>
                    {COLUMNS.map((column) => (
                      <TableHead key={column} className="text-start font-semibold text-[#6A7282]">
                        {t(`table.columns.${column}`)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((booking) => (
                    <BookingRow key={booking._id} booking={booking} />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="py-14 text-center text-sm text-gray-500">
              {t(search || source || status !== "all" ? "table.emptyFiltered" : "table.empty")}
            </p>
          ))}

        {pages > 1 && (
          <Pagination
            currentPage={Math.min(page, pages)}
            totalPages={pages}
            onPageChange={(next) => setParams({ page: next })}
          />
        )}
      </section>
    </div>
  );
}
