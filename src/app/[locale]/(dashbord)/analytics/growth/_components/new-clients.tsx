"use client";

import { useLocale, useTranslations } from "next-intl";
import SearchBox from "@/shared/components/search-box";
import { useNewClients } from "@/shared/lib/hooks/analytics/use-growth";
import { parsePage, useUrlParams } from "@/shared/lib/hooks/use-url-params";
import { AnalyticsScope, DayRange } from "@/shared/lib/types/analytics/growth";
import { formatNumber, formatPercent } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import ClientsTable from "./clients-table";
import Figure from "./figure";
import Section from "./section";

export default function NewClients({ scope, range }: { scope: AnalyticsScope; range: DayRange }) {
  const t = useTranslations("Growth");
  const locale = useLocale();
  const { searchParams, setParams } = useUrlParams();
  const search = searchParams.get("newSearch") ?? "";
  const query = useNewClients({
    ...scope,
    ...range,
    ...(search && { search }),
    page: parsePage(searchParams.get("newPage")),
    limit: 20,
  });
  const summary = query.data?.summary;
  const number = (value: number) => formatNumber(value, locale);
  const date = (value: string) => formatRiyadhDate(value, locale) ?? "";

  return (
    <Section
      title={t("newClients.title")}
      note={t("newClients.definition")}
      query={query}
      hasData={!!query.data}
      action={
        <SearchBox
          defaultValue={search}
          placeholder={t("clients.search")}
          onSearch={(value) => setParams({ newSearch: value, newPage: null })}
          className="w-full sm:w-64"
        />
      }
    >
      {query.data && summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Figure
              label={t("newClients.count")}
              value={number(summary.newClients)}
              change={summary.changePercent}
              hint={t("newClients.previous", {
                count: number(summary.previous.newClients),
                from: date(summary.previous.from),
                to: date(summary.previous.to),
              })}
            />
            <Figure
              label={t("newClients.stillSubscribed")}
              value={number(summary.stillSubscribed)}
              hint={t("newClients.ofNew", {
                percent: formatPercent(share(summary.stillSubscribed, summary.newClients), locale),
              })}
            />
            <Figure
              label={t("newClients.cameBack")}
              value={number(summary.cameBackForMore)}
              hint={t("newClients.ofNew", {
                percent: formatPercent(share(summary.cameBackForMore, summary.newClients), locale),
              })}
            />
          </div>
          <ClientsTable result={query.data} onPageChange={(page) => setParams({ newPage: page })} />
        </>
      )}
    </Section>
  );
}

function share(part: number, whole: number) {
  return whole ? (part / whole) * 100 : null;
}
