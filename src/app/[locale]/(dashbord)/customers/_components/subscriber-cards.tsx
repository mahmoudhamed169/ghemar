"use client";

import { useTranslations } from "next-intl";
import { Package, UserCheck, UserMinus } from "lucide-react";
import StatCard from "@/shared/components/stats/stat-card";
import { useSubscribersSummary } from "@/shared/lib/hooks/analytics/use-growth";

/** all the clients the admin may see, whatever the table's filters */
export default function SubscriberCards() {
  const t = useTranslations("customers.stats");
  const { data, isLoading, isError } = useSubscribersSummary();
  const summary = data?.data;
  const show = (value?: number) =>
    value !== undefined ? value.toLocaleString("en-US") : isLoading ? "…" : "—";
  const caption = !summary && isError ? t("subscribersError") : t("notFiltered");

  return (
    <>
      <StatCard
        title={t("currentSubscribers")}
        value={show(summary?.currentSubscribers)}
        caption={caption}
        icon={UserCheck}
        iconColor="text-[#0C6175]"
        iconBg="bg-[#0C6175]/10"
      />
      <StatCard
        title={t("formerSubscribers")}
        value={show(summary?.states.former)}
        caption={caption}
        icon={UserMinus}
        iconColor="text-red-500"
        iconBg="bg-red-50"
      />
      <StatCard
        title={t("unusedBags")}
        value={show(summary?.bags.unused)}
        caption={caption}
        icon={Package}
        iconColor="text-amber-600"
        iconBg="bg-amber-50"
      />
    </>
  );
}
