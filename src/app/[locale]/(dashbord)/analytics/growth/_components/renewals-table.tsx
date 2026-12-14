"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRenewals } from "@/shared/lib/hooks/analytics/use-growth";
import { AnalyticsScope, DayRange, RenewalFigures } from "@/shared/lib/types/analytics/growth";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import Section from "./section";

const COLUMNS = ["ended", "renewed", "pending", "notRenewed", "usedUp", "expired"] as const;

export default function RenewalsTable({ scope, range }: { scope: AnalyticsScope; range: DayRange }) {
  const t = useTranslations("Growth.renewals");
  const locale = useLocale();
  const query = useRenewals({ ...scope, ...range });
  const result = query.data?.data;

  const cells = (row: RenewalFigures) => (
    <>
      {COLUMNS.map((column) => (
        <TableCell key={column} className="text-center tabular-nums">
          {formatNumber(row[column], locale)}
        </TableCell>
      ))}
      <TableCell className="text-center font-bold tabular-nums">
        {formatPercent(row.renewalPercent, locale)}
      </TableCell>
    </>
  );

  return (
    <Section
      title={t("title")}
      note={result && t("note", { days: formatNumber(result.renewalWindowDays, locale) })}
      query={query}
      hasData={!!result}
    >
      {result && (
        <Table className="min-w-[820px]">
          <TableHeader>
            <TableRow className="h-12">
              <TableHead className="text-start font-semibold text-[#6A7282]">{t("package")}</TableHead>
              {COLUMNS.map((column) => (
                <TableHead key={column} className="text-center font-semibold text-[#6A7282]">
                  {t(column)}
                </TableHead>
              ))}
              <TableHead className="text-center font-semibold text-[#6A7282]">{t("percent")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!result.packages.length && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length + 2} className="py-10 text-center text-gray-400">
                  {t("empty")}
                </TableCell>
              </TableRow>
            )}
            {result.packages.map((pkg) => (
              <TableRow key={pkg.packageId} className="h-12">
                <TableCell className="font-medium">
                  {locale === "ar" ? pkg.nameAr || pkg.name : pkg.name || pkg.nameAr}
                </TableCell>
                {cells(pkg)}
              </TableRow>
            ))}
          </TableBody>
          {result.packages.length > 0 && (
            <TableFooter>
              <TableRow className="h-12 font-bold">
                <TableCell>{t("total")}</TableCell>
                {cells(result.total)}
              </TableRow>
            </TableFooter>
          )}
        </Table>
      )}
    </Section>
  );
}
