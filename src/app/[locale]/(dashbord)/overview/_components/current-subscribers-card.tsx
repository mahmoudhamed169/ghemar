"use client";

import { useTranslations } from "next-intl";
import { UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import StatCard from "@/shared/components/stats/stat-card";
import { useSubscribersSummary } from "@/shared/lib/hooks/analytics/use-growth";
import { formatNumber } from "../_lib/format";

/** asked for by the browser, so a slow or failing report never holds the overview back */
export default function CurrentSubscribersCard() {
  const t = useTranslations("overview.stats");
  const { data, isLoading, isError } = useSubscribersSummary();
  const summary = data?.data;

  return (
    <Link
      href="/analytics/growth"
      className="block h-full rounded-xl transition-shadow hover:shadow-md [&>div]:h-full"
    >
      <StatCard
        title={t("currentSubscribers")}
        value={summary ? formatNumber(summary.currentSubscribers) : isLoading ? "…" : "—"}
        caption={
          summary
            ? t("ofClients", { total: formatNumber(summary.totalClients) })
            : isError
              ? t("subscribersError")
              : undefined
        }
        icon={UserCheck}
        iconColor="text-[#0C6175]"
        iconBg="bg-[#0C6175]/10"
      />
    </Link>
  );
}
