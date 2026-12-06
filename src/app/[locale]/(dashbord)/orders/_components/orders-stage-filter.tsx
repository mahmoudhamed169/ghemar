"use client";

import { Suspense, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, LayoutList, PackageCheck, Truck, WashingMachine, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { OrderStatus } from "@/shared/lib/types/orders/order";
import {
  isOrderStage,
  ORDER_STAGE_KEYS,
  ORDER_STAGES,
  OrderStage,
  stageOfStatus,
} from "@/shared/lib/utils/order-stages";
import OrderStatusBadge from "./order-status-badge";
import { StatusFlowButton } from "./orders-status-filter";

export type StageCounts = Partial<Record<OrderStage | "all", number>>;

const STAGE_ICON = {
  all: LayoutList,
  pickup: Truck,
  laundry: WashingMachine,
  return: PackageCheck,
  done: CheckCircle2,
} as const;

const STAGE_ACCENT: Record<OrderStage | "all", string> = {
  all: "text-gray-600 bg-gray-100",
  pickup: "text-amber-700 bg-amber-50",
  laundry: "text-sky-700 bg-sky-50",
  return: "text-emerald-700 bg-emerald-50",
  done: "text-gray-500 bg-gray-100",
};

function OrdersStageFilterContent({ counts }: { counts?: StageCounts | null }) {
  const t = useTranslations("orders.stages");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentStatus = searchParams.get("status") ?? "";
  const stageParam = searchParams.get("stage");
  const activeStage: OrderStage | "all" =
    (isOrderStage(stageParam) ? stageParam : stageOfStatus(currentStatus)) ?? "all";

  const update = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)));
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const tabs: (OrderStage | "all")[] = ["all", ...ORDER_STAGE_KEYS];
  const stageStatuses: readonly OrderStatus[] = activeStage === "all" ? [] : ORDER_STAGES[activeStage];

  return (
    <div className="space-y-3">
      <div className="flex items-stretch gap-3">
        <div className="grid flex-1 grid-flow-col auto-cols-[minmax(150px,1fr)] gap-2 overflow-x-auto pb-1">
          {tabs.map((key) => {
            const Icon = STAGE_ICON[key];
            const isActive = activeStage === key;
            const count = counts?.[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => update({ stage: key === "all" ? null : key, status: null })}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-right transition-all",
                  isActive
                    ? "border-[#0C6175] bg-[#0C6175] text-white shadow-sm"
                    : "border-gray-200 bg-white hover:bg-gray-50",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    isActive ? "bg-white/15 text-white" : STAGE_ACCENT[key],
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold whitespace-nowrap">{t(`${key}.label`)}</span>
                    {count !== undefined && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
                          isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-700",
                        )}
                      >
                        {count.toLocaleString("en-US")}
                      </span>
                    )}
                  </span>
                  <span className={cn("text-[11px] leading-snug", isActive ? "text-white/80" : "text-gray-400")}>
                    {t(`${key}.hint`)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="hidden sm:flex items-start">
          <StatusFlowButton />
        </div>
      </div>

      {stageStatuses.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400">{t("narrow")}</span>
          {stageStatuses.map((status) => {
            const isSelected = currentStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => update({ stage: activeStage as OrderStage, status: isSelected ? null : status })}
                className={cn("rounded-full transition-all", isSelected && "ring-2 ring-[#0C6175] ring-offset-1")}
              >
                <OrderStatusBadge status={status} />
              </button>
            );
          })}
          {currentStatus && (
            <button
              type="button"
              onClick={() => update({ status: null })}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-3 h-3" />
              {t("clearStatus")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Orders split by stage: waiting for pickup → picked up / at the laundry → ready to return → finished
export default function OrdersStageFilter({ counts }: { counts?: StageCounts | null }) {
  return (
    <Suspense fallback={null}>
      <OrdersStageFilterContent counts={counts} />
    </Suspense>
  );
}
