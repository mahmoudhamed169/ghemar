import { OrderStatus } from "@/shared/lib/types/orders/order";
import { isOrderStage, ORDER_STAGES, OrderStage } from "./order-stages";

interface RawSearchParams {
  page?: string;
  search?: string;
  status?: string;
  stage?: string;
  isExpressWash?: string;
  branchId?: string;
  orderId?: string;
  late?: string;
}

export function parseOrdersSearchParams(params: RawSearchParams) {
  const currentStage: OrderStage | undefined = isOrderStage(params.stage) ? params.stage : undefined;
  // one picked status wins; otherwise every status of the picked stage
  const currentStatus: OrderStatus | OrderStatus[] | undefined = params.status
    ? (params.status as OrderStatus)
    : currentStage
      ? [...ORDER_STAGES[currentStage]]
      : undefined;
  return {
    currentPage: Number(params.page) || 1,
    currentSearch: params.search ?? "",
    currentStage,
    currentStatus,
    currentIsExpressWash:
      params.isExpressWash === "true"
        ? true
        : params.isExpressWash === "false"
          ? false
          : undefined,
    currentBranchId: params.branchId ?? undefined,
    currentLate: params.late === "true" ? true : undefined,
    // a Mongo id only — anything else would make the API fail
    currentOrderId:
      params.orderId && /^[a-f\d]{24}$/i.test(params.orderId)
        ? params.orderId
        : undefined,
  };
}
