"use client";

import { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock, Package, UserCheck, UserMinus, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import SearchBox from "@/shared/components/search-box";
import StatCard from "@/shared/components/stats/stat-card";
import StatsRow from "@/shared/components/stats/stats-row";
import StatsRowSkeleton from "@/shared/components/stats/stats-row-skeleton";
import { useClientsByState, useSubscribersSummary } from "@/shared/lib/hooks/analytics/use-growth";
import { parsePage, useUrlParams } from "@/shared/lib/hooks/use-url-params";
import {
  AnalyticsScope,
  CLIENT_STATES,
  ClientState,
  isClientState,
} from "@/shared/lib/types/analytics/growth";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDateTime } from "@/shared/lib/utils/riyadh-time";
import { LoadError } from "../../_components/analytics-filters";
import ClientsTable from "./clients-table";
import Section from "./section";

const CARD =
  "block w-full h-full text-start rounded-xl transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#0C6175] [&>div]:h-full";

/** every state's clients, or all of them */
type Listed = ClientState | "all";

export default function SubscribersOverview({ scope }: { scope: AnalyticsScope }) {
  const t = useTranslations("Growth");
  const locale = useLocale();
  const { searchParams, setParams } = useUrlParams();
  const query = useSubscribersSummary(scope);
  const summary = query.data?.data;

  const rawState = searchParams.get("state");
  const listed: Listed | null = rawState === "all" || isClientState(rawState) ? rawState : null;
  const number = (value: number) => formatNumber(value, locale);

  const list = (state: Listed | null) =>
    setParams({ state, statePage: null, stateSearch: null });
  const toggle = (state: Listed) => list(listed === state ? null : state);

  return (
    <div className="space-y-4">
      {query.isError && (
        <LoadError message={query.error.message} onRetry={() => query.refetch()} />
      )}
      {query.isLoading && <StatsRowSkeleton />}

      {summary && (
        <>
          <StatsRow>
            <button type="button" className={CARD} onClick={() => list("current")}>
              <StatCard
                title={t("cards.current")}
                value={number(summary.currentSubscribers)}
                caption={t("cards.giftOnly", { count: number(summary.states.gift_only) })}
                icon={UserCheck}
                iconColor="text-white"
                iconBg="bg-[#0C6175]"
              />
            </button>
            <StatCard
              title={t("cards.unusedBags")}
              value={number(summary.bags.unused)}
              caption={t("cards.bagsSplit", {
                paid: number(summary.bags.paid),
                gift: number(summary.bags.gift),
              })}
              icon={Package}
              iconColor="text-blue-500"
              iconBg="bg-blue-50"
            />
            <Link href="/follow-ups?reason=expiring_soon" className={CARD}>
              <StatCard
                title={t("cards.expiring", { days: number(summary.bags.expiringWithinDays) })}
                value={number(summary.bags.expiringSoon)}
                caption={t("cards.expiringClients", { count: number(summary.bags.expiringClients) })}
                icon={CalendarClock}
                iconColor="text-amber-600"
                iconBg="bg-amber-50"
              />
            </Link>
            <button type="button" className={CARD} onClick={() => list("former")}>
              <StatCard
                title={t("cards.former")}
                value={number(summary.states.former)}
                caption={t("cards.formerHint")}
                icon={UserMinus}
                iconColor="text-red-500"
                iconBg="bg-red-50"
              />
            </button>
          </StatsRow>

          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{t("states.title")}</h2>
              <p className="text-xs text-gray-500">
                {t("asOf", { time: formatRiyadhDateTime(summary.asOf, locale) ?? "—" })}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {CLIENT_STATES.map((state) => (
                <StateButton
                  key={state}
                  pressed={listed === state}
                  onClick={() => toggle(state)}
                  count={number(summary.states[state])}
                  name={t(`states.${state}.name`)}
                  meaning={t(`states.${state}.meaning`)}
                />
              ))}
              <StateButton
                pressed={listed === "all"}
                onClick={() => toggle("all")}
                count={number(summary.totalClients)}
                name={t("states.total")}
                meaning={t("states.totalMeaning")}
              />
            </div>
          </section>
        </>
      )}

      {listed && <StateClients key={listed} state={listed} scope={scope} onClose={() => list(null)} />}
    </div>
  );
}

function StateButton({
  pressed,
  onClick,
  count,
  name,
  meaning,
}: {
  pressed: boolean;
  onClick: () => void;
  count: ReactNode;
  name: string;
  meaning: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`text-start rounded-xl border p-3 transition-colors ${
        pressed ? "border-[#0C6175] bg-[#0C6175]/5" : "border-gray-200 hover:bg-gray-50"
      }`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{name}</span>
        <span className="text-lg font-bold tabular-nums">{count}</span>
      </span>
      <span className="block text-xs text-gray-500 mt-0.5">{meaning}</span>
    </button>
  );
}

function StateClients({
  state,
  scope,
  onClose,
}: {
  state: Listed;
  scope: AnalyticsScope;
  onClose: () => void;
}) {
  const t = useTranslations("Growth");
  const { searchParams, setParams } = useUrlParams();
  const search = searchParams.get("stateSearch") ?? "";
  const query = useClientsByState({
    ...scope,
    ...(state !== "all" && { state }),
    ...(search && { search }),
    page: parsePage(searchParams.get("statePage")),
    limit: 20,
  });

  return (
    <Section
      title={state === "all" ? t("states.total") : t(`states.${state}.name`)}
      note={state === "all" ? undefined : t(`states.${state}.meaning`)}
      query={query}
      hasData={!!query.data}
      action={
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <SearchBox
            defaultValue={search}
            placeholder={t("clients.search")}
            onSearch={(value) => setParams({ stateSearch: value, statePage: null })}
            className="flex-1 sm:w-64"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t("clients.close")}
            title={t("clients.close")}
            className="h-11 w-11 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
          >
            <X size={18} />
          </button>
        </div>
      }
    >
      {query.data && (
        <ClientsTable result={query.data} onPageChange={(page) => setParams({ statePage: page })} />
      )}
    </Section>
  );
}
