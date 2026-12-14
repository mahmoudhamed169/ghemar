"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useDailySnapshots } from "@/shared/lib/hooks/analytics/use-growth";
import { AnalyticsScope, DayRange } from "@/shared/lib/types/analytics/growth";
import Section from "./section";

const DailyChart = dynamic(() => import("./daily-chart"), {
  ssr: false,
  loading: () => <div className="h-[280px] rounded-xl bg-gray-50 animate-pulse" />,
});

export default function DailySnapshots({ scope, range }: { scope: AnalyticsScope; range: DayRange }) {
  const t = useTranslations("Growth.daily");
  const { branchId, cityId } = scope;
  const query = useDailySnapshots({ ...(branchId && { branchId }), ...range });
  const days = query.data?.data;

  return (
    <Section
      title={t("title")}
      note={
        <>
          {t("note")}
          {cityId && <span className="block text-amber-700">{t("noCity")}</span>}
        </>
      }
      query={query}
      hasData={!!days}
    >
      {days?.length ? (
        <DailyChart days={days} />
      ) : (
        <p className="py-10 text-center text-sm text-gray-500">{t("empty")}</p>
      )}
    </Section>
  );
}
