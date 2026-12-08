"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, Info, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { useDriverPunctuality } from "@/shared/lib/hooks/analytics/use-analytics";
import { DriverPunctuality } from "@/shared/lib/types/analytics/analytics";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { lastDaysRange } from "@/shared/lib/utils/tracking-math";
import { DriverSelect, LoadError, PeriodDays, PeriodPresets } from "../../_components/analytics-filters";
import { LateRatePill, StatsCell } from "./late-rate";

type SortKey = "overall" | "pickups" | "deliveries" | "avgDelay";

const SORTERS: Record<SortKey, (d: DriverPunctuality) => number> = {
  overall: (d) => d.overall.lateRate,
  pickups: (d) => d.pickups.lateRate,
  deliveries: (d) => d.deliveries.lateRate,
  avgDelay: (d) => d.overall.avgDelayMinutes,
};

export default function PunctualityTable() {
  const t = useTranslations("Analytics.punctuality");
  const tc = useTranslations("Analytics.common");
  const locale = useLocale();

  const [days, setDays] = useState<PeriodDays>(30);
  const [range, setRange] = useState(() => lastDaysRange(30));
  const [driverId, setDriverId] = useState("");
  // the most late first
  const [sortKey, setSortKey] = useState<SortKey>("overall");

  const { data, isLoading, isFetching, isError, refetch } = useDriverPunctuality({
    ...range,
    ...(driverId && { driverId }),
  });
  const result = data?.data;

  const rows = useMemo(() => {
    const by = SORTERS[sortKey];
    return [...(result?.drivers ?? [])].sort(
      (a, b) => by(b) - by(a) || b.overall.total - a.overall.total,
    );
  }, [result, sortKey]);

  const sortableHead = (key: SortKey, label: string) => (
    <TableHead className="text-center font-semibold text-[#6A7282]">
      <button
        type="button"
        onClick={() => setSortKey(key)}
        aria-pressed={sortKey === key}
        className={`inline-flex items-center gap-1 hover:text-[#0C6175] ${sortKey === key ? "text-[#0C6175]" : ""}`}
      >
        {label}
        {sortKey === key && <ArrowDown size={14} />}
      </button>
    </TableHead>
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
        <PeriodPresets
          value={days}
          onChange={(d) => {
            setDays(d);
            setRange(lastDaysRange(d));
          }}
        />
        <DriverSelect value={driverId} onChange={setDriverId} />
        {result && (
          <p className="sm:ms-auto text-xs text-gray-500">
            {tc("range", {
              from: formatRiyadhDate(result.from, locale) ?? "",
              to: formatRiyadhDate(result.to, locale) ?? "",
            })}
          </p>
        )}
      </div>

      {isError && <LoadError onRetry={() => refetch()} />}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
        <div className="overflow-x-auto relative">
          {isFetching && !isLoading && (
            <Loader2 className="absolute top-2 end-2 animate-spin text-[#0C6175]" size={18} />
          )}
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="h-14">
                <TableHead className="text-start font-semibold text-[#6A7282]">{t("driver")}</TableHead>
                {sortableHead("pickups", t("pickups"))}
                {sortableHead("deliveries", t("deliveries"))}
                {sortableHead("overall", t("overall"))}
                {sortableHead("avgDelay", t("avgDelay"))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10">
                    <Loader2 className="mx-auto animate-spin text-gray-400" />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !rows.length && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-gray-400 py-10">
                    {t("empty")}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((d) => (
                <TableRow key={d.driverId} className="h-16">
                  <TableCell>
                    <Link
                      href={`/drivers/${encodeURIComponent(d.driverId)}/orders?name=${encodeURIComponent(d.name)}`}
                      className="font-semibold text-[#000709] hover:text-[#0C6175] hover:underline"
                    >
                      {d.name}
                    </Link>
                    <p className="text-xs text-gray-400" dir="ltr">
                      {d.phone}
                    </p>
                  </TableCell>
                  <TableCell className="text-center">
                    <StatsCell stats={d.pickups} lateLabel={t("late")} />
                  </TableCell>
                  <TableCell className="text-center">
                    <StatsCell stats={d.deliveries} lateLabel={t("late")} />
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-sm tabular-nums">
                        {t("lateOf", {
                          late: formatNumber(d.overall.late, locale),
                          total: formatNumber(d.overall.total, locale),
                        })}
                      </span>
                      <LateRatePill stats={d.overall} className="text-sm" />
                    </div>
                  </TableCell>
                  <TableCell className="text-center tabular-nums font-medium">
                    {d.overall.late
                      ? t("minutes", { count: formatNumber(d.overall.avgDelayMinutes, locale) })
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {result && (
          <p className="text-xs text-gray-400 inline-flex items-center gap-1">
            <Info size={12} />
            {t("note", { minutes: result.lateThresholdMinutes })}
          </p>
        )}
      </div>
    </div>
  );
}
