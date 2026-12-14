"use client";

import { useTranslations } from "next-intl";
import BranchSelect from "@/shared/components/branch-select";
import { useIsSuperAdmin } from "@/shared/lib/hooks/use-is-super-admin";
import { useUrlParams } from "@/shared/lib/hooks/use-url-params";
import { AnalyticsScope } from "@/shared/lib/types/analytics/growth";
import { resolvePeriod } from "@/shared/lib/utils/report-period";
import { riyadhToday } from "@/shared/lib/utils/tracking-math";
import { CitySelect } from "../../_components/analytics-filters";
import PeriodFilter from "./period-filter";
import SubscribersOverview from "./subscribers-overview";
import NewClients from "./new-clients";
import GrowthSummary from "./growth-summary";
import DailySnapshots from "./daily-snapshots";
import RenewalsTable from "./renewals-table";
import DistrictsTable from "./districts-table";

export default function GrowthView() {
  const t = useTranslations("Growth");
  const isSuperAdmin = useIsSuperAdmin();
  const { searchParams, setParams } = useUrlParams();

  const today = riyadhToday();
  const period = resolvePeriod(
    {
      period: searchParams.get("period"),
      from: searchParams.get("from"),
      to: searchParams.get("to"),
    },
    today,
  );
  const range = { from: period.from, to: period.to };

  const branchId = searchParams.get("branchId") ?? "";
  const cityId = searchParams.get("cityId") ?? "";
  const scope: AnalyticsScope = {
    ...(branchId && { branchId }),
    ...(cityId && { cityId }),
  };
  // both lists start again when what they list changes
  const firstPages = { statePage: null, newPage: null };

  return (
    <div className="space-y-6">
      {isSuperAdmin && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row gap-3 sm:items-end">
          <BranchSelect
            value={branchId}
            onChange={(value) => setParams({ branchId: value, ...firstPages })}
          />
          <CitySelect
            value={cityId}
            onChange={(value) => setParams({ cityId: value, ...firstPages })}
          />
        </div>
      )}

      <SubscribersOverview scope={scope} />

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <PeriodFilter
          value={period}
          today={today}
          onChange={({ period: next, from, to }) =>
            setParams({
              period: next,
              from: next === "custom" ? from : null,
              to: next === "custom" ? to : null,
              newPage: null,
            })
          }
        />
        <p className="text-xs text-gray-500">{t("period.hint")}</p>
      </div>

      <GrowthSummary scope={scope} range={range} />
      <NewClients scope={scope} range={range} />
      <RenewalsTable scope={scope} range={range} />
      <DailySnapshots scope={scope} range={range} />
      <DistrictsTable scope={scope} />
    </div>
  );
}
