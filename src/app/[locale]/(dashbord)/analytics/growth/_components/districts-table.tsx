"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Megaphone } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDistricts } from "@/shared/lib/hooks/analytics/use-growth";
import { AnalyticsScope, DistrictOpportunity } from "@/shared/lib/types/analytics/growth";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import Section from "./section";

const COLUMNS = [
  "name",
  "totalClients",
  "currentSubscribers",
  "formerSubscribers",
  "neverSubscribed",
  "subscriberPercent",
  "revenue",
] as const;
type Column = (typeof COLUMNS)[number];

const HIGHLIGHTED = 5;
const COLLAPSED_ROWS = 15;

/**
 * The known districts with the most clients who never subscribed: the best places to
 * advertise. Only those above the average, or a short list would be highlighted whole.
 */
function bestToAdvertise(districts: DistrictOpportunity[]) {
  const known = districts.filter((d) => d.name && d.neverSubscribed > 0);
  const average = known.reduce((sum, d) => sum + d.neverSubscribed, 0) / known.length;
  return new Set(
    known
      .filter((d) => d.neverSubscribed >= average)
      .sort((a, b) => b.neverSubscribed - a.neverSubscribed)
      .slice(0, HIGHLIGHTED)
      .map((d) => d.key),
  );
}

export default function DistrictsTable({ scope }: { scope: AnalyticsScope }) {
  const t = useTranslations("Growth.districts");
  const locale = useLocale();
  const query = useDistricts(scope);
  const districts = query.data?.data.districts;
  const [sort, setSort] = useState<{ by: Column; descending: boolean }>({
    by: "neverSubscribed",
    descending: true,
  });
  const [expanded, setExpanded] = useState(false);

  const best = useMemo(() => bestToAdvertise(districts ?? []), [districts]);
  const rows = useMemo(() => {
    const direction = sort.descending ? -1 : 1;
    return [...(districts ?? [])].sort((a, b) => {
      const x = a[sort.by];
      const y = b[sort.by];
      // unknown values stay at the bottom, whichever the direction
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      if (typeof x === "string" || typeof y === "string") {
        return String(x).localeCompare(String(y), locale) * direction;
      }
      return (x - y) * direction;
    });
  }, [districts, sort, locale]);
  const visible = expanded ? rows : rows.slice(0, COLLAPSED_ROWS);

  const sortBy = (by: Column) =>
    setSort((current) => ({
      by,
      descending: current.by === by ? !current.descending : by !== "name",
    }));

  return (
    <Section title={t("title")} note={t("note")} query={query} hasData={!!districts}>
      <Table className="min-w-[820px]">
        <TableHeader>
          <TableRow className="h-12">
            {COLUMNS.map((column) => {
              const active = sort.by === column;
              const Arrow = sort.descending ? ArrowDown : ArrowUp;
              return (
                <TableHead
                  key={column}
                  aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}
                  className={`font-semibold text-[#6A7282] ${column === "name" ? "text-start" : "text-center"}`}
                >
                  <button
                    type="button"
                    onClick={() => sortBy(column)}
                    className={`inline-flex items-center gap-1 hover:text-[#0C6175] ${active ? "text-[#0C6175]" : ""}`}
                  >
                    {t(column)}
                    {active && <Arrow size={14} />}
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={COLUMNS.length} className="py-10 text-center text-gray-400">
                {t("empty")}
              </TableCell>
            </TableRow>
          )}
          {visible.map((district) => {
            const highlighted = best.has(district.key);
            return (
              <TableRow
                key={district.key ?? "unknown"}
                className={`h-12 tabular-nums ${highlighted ? "bg-amber-50/70 hover:bg-amber-50" : ""}`}
              >
                <TableCell>
                  <span className={district.name ? "font-medium" : "text-gray-500"}>
                    {district.name ?? t("unknown")}
                  </span>
                  {highlighted && (
                    <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                      <Megaphone size={12} />
                      {t("opportunity")}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-center">{formatNumber(district.totalClients, locale)}</TableCell>
                <TableCell className="text-center">{formatNumber(district.currentSubscribers, locale)}</TableCell>
                <TableCell className="text-center">{formatNumber(district.formerSubscribers, locale)}</TableCell>
                <TableCell className={`text-center ${highlighted ? "font-bold text-amber-800" : ""}`}>
                  {formatNumber(district.neverSubscribed, locale)}
                </TableCell>
                <TableCell className="text-center">{formatPercent(district.subscriberPercent, locale)}</TableCell>
                <TableCell className="text-center whitespace-nowrap">
                  {t("money", { value: formatNumber(district.revenue, locale, 2) })}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {rows.length > COLLAPSED_ROWS && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-sm font-semibold text-[#0C6175] hover:underline"
        >
          {expanded ? t("showLess") : t("showAll", { count: formatNumber(rows.length, locale) })}
        </button>
      )}
    </Section>
  );
}
