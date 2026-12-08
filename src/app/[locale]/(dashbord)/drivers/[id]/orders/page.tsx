import { getTranslations } from "next-intl/server";
import { parseOrdersSearchParams } from "@/shared/lib/utils/parse-orders-search-params";
import { getOrders } from "@/shared/lib/services/orders/get-orders";
import OrdersTable from "@/app/[locale]/(dashbord)/orders/_components/orders-table";
import OrdersFilters from "@/app/[locale]/(dashbord)/orders/_components/orders-filter";
import { Suspense } from "react";
import OrdersStageFilter from "@/app/[locale]/(dashbord)/orders/_components/orders-stage-filter";
import OrdersStageCounts from "@/app/[locale]/(dashbord)/orders/_components/orders-stage-counts";
import { scheduleKindOfStage } from "@/shared/lib/utils/order-stages";
import OrdersLiveRefresher from "@/app/[locale]/(dashbord)/orders/_components/orders-live-refresher";
import AutoRefresh from "@/shared/components/auto-refresh";
import PunctualityCard from "@/app/[locale]/(dashbord)/analytics/punctuality/_components/punctuality-card";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    isExpressWash?: string;
    name?: string;
    late?: string;
  }>;
}

export default async function DriverOrdersPage({ params, searchParams }: Props) {
  const { id: driverId } = await params;
  const resolved = await searchParams;
  const t = await getTranslations("drivers.actions");
  const { currentPage, currentSearch, currentStage, currentStatus, currentIsExpressWash, currentLate } =
    parseOrdersSearchParams(resolved);

  const groupByDay = scheduleKindOfStage(currentStage, currentStatus);

  const { data: orders, pagination } = await getOrders({
    sort: groupByDay === "pickup" ? "pickupTime" : undefined,
    page: currentPage,
    search: currentSearch,
    status: currentStatus,
    isExpressWash: currentIsExpressWash,
    driverId,
    late: currentLate,
  });

  const pageSize = Number(pagination.limit) || orders.length;
  const totalPages = Math.ceil(pagination.total / pageSize);
  const name = resolved.name ? decodeURIComponent(resolved.name) : null;

  return (
    <main className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold">
          {t("order_history_page_title")}
          {name && <span className="text-[#0C6175]"> — {name}</span>}
        </h1>
        <AutoRefresh intervalMs={60000} showButton />
      </div>
      <OrdersLiveRefresher />
      <PunctualityCard driverId={driverId} />
      <OrdersFilters />
      <Suspense
        key={JSON.stringify([currentSearch, currentIsExpressWash, currentLate])}
        fallback={<OrdersStageFilter />}
      >
        <OrdersStageCounts search={currentSearch} isExpressWash={currentIsExpressWash} driverId={driverId} late={currentLate} />
      </Suspense>
      <OrdersTable
        orders={orders}
        page={currentPage}
        pageSize={pageSize}
        totalPages={totalPages}
        groupByDay={groupByDay}
      />
    </main>
  );
}
