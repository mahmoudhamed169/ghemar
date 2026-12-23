import { parseOrdersSearchParams } from "@/shared/lib/utils/parse-orders-search-params";
import { getOrders } from "@/shared/lib/services/orders/get-orders";
import { Suspense } from "react";
import OrdersTable from "./_components/orders-table";
import OrdersStats from "./_components/orders-stats";
import OrdersFilters from "./_components/orders-filter";
import OrdersStageFilter from "./_components/orders-stage-filter";
import OrdersStageCounts from "./_components/orders-stage-counts";
import { scheduleKindOfStage } from "@/shared/lib/utils/order-stages";
import StatsRowSkeleton from "@/shared/components/stats/stats-row-skeleton";

interface Props {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    stage?: string;
    isExpressWash?: string;
    branchId?: string;
    orderId?: string;
    late?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: Props) {
  const { currentPage, currentSearch, currentStage, currentStatus, currentIsExpressWash, currentBranchId, currentOrderId, currentLate } =
    parseOrdersSearchParams(await searchParams);

  const groupByDay = scheduleKindOfStage(currentStage, currentStatus);

  const { data: orders, pagination } = await getOrders({
    sort: groupByDay === "pickup" ? "pickupTime" : undefined,
    page: currentPage,
    search: currentSearch,
    status: currentStatus,
    isExpressWash: currentIsExpressWash,
    branchId: currentBranchId,
    orderId: currentOrderId,
    late: currentLate,
  });

  const pageSize = Number(pagination.limit) || orders.length;
  const totalPages = Math.ceil(pagination.total / pageSize);

  // the cards break orders down by status, so they ignore the status tab
  const statsFilters = {
    search: currentSearch,
    isExpressWash: currentIsExpressWash,
    branchId: currentBranchId,
    late: currentLate,
  };

  // the same filters reload both, but sibling keys must differ
  const filtersKey = JSON.stringify(statsFilters);

  return (
    <>
      <Suspense
        key={`stats-${filtersKey}`}
        fallback={<StatsRowSkeleton />}
      >
        <OrdersStats {...statsFilters} />
      </Suspense>
      <OrdersFilters />
      <Suspense key={`stages-${filtersKey}`} fallback={<OrdersStageFilter />}>
        <OrdersStageCounts {...statsFilters} />
      </Suspense>
      <OrdersTable
        orders={orders}
        page={currentPage}
        pageSize={pageSize}
        totalPages={totalPages}
        groupByDay={groupByDay}
      />
    </>
  );
}
