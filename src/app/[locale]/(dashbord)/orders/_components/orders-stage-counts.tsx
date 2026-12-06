import { unstable_rethrow } from "next/navigation";
import { getOrders } from "@/shared/lib/services/orders/get-orders";
import { OrdersStatsFilters } from "@/shared/lib/services/orders/get-orders-stats";
import { ORDER_STAGE_KEYS, ORDER_STAGES } from "@/shared/lib/utils/order-stages";
import OrdersStageFilter, { StageCounts } from "./orders-stage-filter";

// Stage tabs with how many orders each stage has (same filters as the table)
export default async function OrdersStageCounts(filters: OrdersStatsFilters) {
  let counts: StageCounts | null = null;
  try {
    const totals = await Promise.all(
      ORDER_STAGE_KEYS.map((stage) =>
        getOrders({ ...filters, status: [...ORDER_STAGES[stage]], page: 1, limit: 1 }).then(
          (r) => r.pagination.total,
        ),
      ),
    );
    counts = Object.fromEntries(ORDER_STAGE_KEYS.map((k, i) => [k, totals[i]]));
    counts.all = totals.reduce((a, b) => a + b, 0);
  } catch (error) {
    unstable_rethrow(error);
    // tabs still work without the numbers
  }
  return <OrdersStageFilter counts={counts} />;
}
