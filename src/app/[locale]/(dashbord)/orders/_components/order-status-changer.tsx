"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown, Loader2, RotateCcw, Undo2, UserCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { OrderStatus, OrderType } from "@/shared/lib/types/orders/order";
import { getNextStatuses, isTerminalStatus } from "@/shared/lib/utils/order-transitions";
import { useUpdateOrderStatus } from "@/shared/lib/hooks/orders/use-update-order-status";
import { useOrder } from "@/shared/lib/hooks/orders/use-order";
import OrderStatusBadge from "./order-status-badge";
import AssignDriverDialog from "./assign-driver-dialog";
import DeliveredBagsDialog from "./delivered-bags-dialog";
import CancelOrderDialog from "./cancel-order-dialog";
import StatusBackConfirmDialog from "./status-back-confirm-dialog";

interface Props {
  orderId: string;
  currentStatus: OrderStatus;
  orderType: OrderType;
  isSorted: boolean;
}

const DEFAULT_SIDE_STATUSES: OrderStatus[] = ["cancelled", "problem_reported"];

/** the step where the bags get linked — moving back before it releases them */
function pickupStep(orderType: OrderType): OrderStatus {
  return orderType === "package_delivery" ? "bags_delivered_and_linked" : "picked_up_from_customer";
}

const itemClass =
  "cursor-pointer rounded-lg py-2 px-3 focus:bg-gray-50 data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed flex items-center gap-2";
const labelClass = "px-3 pt-2 pb-1 text-[11px] font-semibold text-gray-400";

// The admin may set any status of the order's flow, forward or back, plus the
// side statuses. The flow comes from the order details (GET /api/admin/orders/:id),
// which the list doesn't carry, so it's fetched when the menu opens.
export default function OrderStatusChanger({
  orderId,
  currentStatus,
  orderType,
  isSorted,
}: Props) {
  const t = useTranslations("orders.status");
  const tc = useTranslations("orders.status_changer");
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";

  const [confirmedStatus, setConfirmedStatus] = useState(currentStatus);
  const [menuOpen, setMenuOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<OrderStatus | null>(null);
  const [deliveredBagsOpen, setDeliveredBagsOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [backTarget, setBackTarget] = useState<OrderStatus | null>(null);
  const { mutate: updateStatus, isPending } = useUpdateOrderStatus();

  // cached details stay readable after the menu closes (the confirm dialog needs them)
  const { data, isLoading, isError } = useOrder(orderId, { enabled: menuOpen });
  const order = data?.data?.order;

  // a refreshed list (new status from the server) replaces our local copy
  const [lastPropStatus, setLastPropStatus] = useState(currentStatus);
  if (lastPropStatus !== currentStatus) {
    setLastPropStatus(currentStatus);
    setConfirmedStatus(currentStatus);
  }

  // completed / cancelled / problem_reported
  const isFinished = isTerminalStatus(confirmedStatus);
  const flow = order?.statusFlow;
  const sideStatuses = order?.sideStatuses ?? DEFAULT_SIDE_STATUSES;
  // computed locally so it follows the status we just set, before the refetch lands
  const currentIndex = flow ? flow.indexOf(confirmedStatus) : -1;
  const isOffFlow = currentIndex === -1; // cancelled / problem_reported
  const backStatuses = flow && !isOffFlow ? flow.slice(0, currentIndex) : [];
  const forwardStatuses = flow
    ? isOffFlow ? [] : flow.slice(currentIndex + 1)
    // details unavailable: fall back to the old next-step list
    : isError ? getNextStatuses(confirmedStatus, orderType) : [];
  const reopenStatuses = flow && isOffFlow ? flow : [];

  // moving past the laundry hand-over needs the pieces sorted first
  const isSortBlocked = (target: OrderStatus) => {
    if (isSorted) return false;
    if (!flow) return confirmedStatus === "delivered_to_laundry" && target !== "driver_assigned";
    const handOver = flow.indexOf("delivered_to_laundry");
    return handOver !== -1 && flow.indexOf(target) > handOver;
  };

  const runUpdate = (status: OrderStatus, onDone?: () => void) =>
    updateStatus(
      { orderId, status },
      {
        onSuccess: (result) => {
          if (!result.success) return;
          setConfirmedStatus(result.status ?? status);
          onDone?.();
        },
      },
    );

  const handleForward = (target: OrderStatus) => {
    // these forward moves open a dialog first, as before
    if (target === "driver_assigned") return setAssignTarget("driver_assigned");
    if (confirmedStatus === "ready_for_return" && target === "driver_on_way_to_laundry_pickup") {
      return setAssignTarget("driver_on_way_to_laundry_pickup");
    }
    if (target === "delivered_to_customer") return setDeliveredBagsOpen(true);
    if (isSortBlocked(target)) return;
    runUpdate(target);
  };

  const handleSide = (target: OrderStatus) => {
    if (target === "cancelled") return setCancelOpen(true);
    runUpdate(target);
  };

  const handleDeliveredBagsConfirm = (bagsCount: number) => {
    updateStatus(
      { orderId, status: "delivered_to_customer", deliveredBagsCount: bagsCount },
      {
        onSuccess: (result) => {
          if (result.success) {
            setConfirmedStatus("delivered_to_customer");
            setDeliveredBagsOpen(false);
          }
        },
      },
    );
  };

  // what the back / reopen confirmation warns about
  const pickupIndex = flow ? flow.indexOf(pickupStep(orderType)) : -1;
  const releasesBags =
    !!backTarget &&
    !!flow &&
    pickupIndex !== -1 &&
    flow.indexOf(backTarget) < pickupIndex &&
    (order?.bags?.length ?? 0) > 0;
  const retakesBags = confirmedStatus === "cancelled";

  const renderItem = (status: OrderStatus, onSelect: () => void, back = false) => {
    const blocked = !back && !isOffFlow && isSortBlocked(status);
    const needsDriver =
      confirmedStatus === "ready_for_return" && status === "driver_on_way_to_laundry_pickup";
    return (
      <DropdownMenuItem
        key={status}
        disabled={blocked}
        onSelect={onSelect}
        className={itemClass}
      >
        {back && <Undo2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
        {needsDriver && <UserCheck className="w-3.5 h-3.5 text-gray-500 shrink-0" />}
        <OrderStatusBadge status={status} />
        {blocked && (
          <span className="text-xs text-gray-400 ms-auto whitespace-nowrap">{tc("sort_first")}</span>
        )}
        {needsDriver && !blocked && (
          <span className="text-xs text-gray-400 ms-auto whitespace-nowrap">{tc("assign_driver")}</span>
        )}
      </DropdownMenuItem>
    );
  };

  const currentItem = (
    <DropdownMenuItem key={`current-${confirmedStatus}`} disabled className={`${itemClass} bg-gray-50`}>
      <Check className="w-3.5 h-3.5 text-[#0C6175] shrink-0" />
      <OrderStatusBadge status={confirmedStatus} />
      <span className="text-xs text-gray-400 ms-auto whitespace-nowrap">{tc("current")}</span>
    </DropdownMenuItem>
  );

  return (
    <>
      <DropdownMenu dir={dir} open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          {isFinished ? (
            // a finished order has no status button as before — only a quiet
            // "reopen" pill, for the rare case it needs to be opened again
            <button
              disabled={isPending}
              title={tc("reopen_hint")}
              className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-dashed border-gray-300 bg-transparent text-xs text-gray-400 font-medium transition hover:border-amber-400 hover:text-amber-600 hover:bg-amber-50 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              ) : (
                <RotateCcw className="w-3 h-3 shrink-0" />
              )}
              <span>{tc("reopen")}</span>
            </button>
          ) : (
            <button
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-600 font-medium transition disabled:opacity-50 max-w-45 truncate"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <>
                  <span className="truncate">{t(confirmedStatus)}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                </>
              )}
            </button>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent align="center" className="min-w-56 max-h-[70vh] overflow-y-auto p-1.5">
          {isLoading && !flow ? (
            <div className="flex items-center justify-center gap-2 py-4 px-3 text-xs text-gray-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {tc("loading")}
            </div>
          ) : (
            <>
              {isError && !flow && (
                <p className="px-3 py-2 text-xs text-red-500">{tc("load_failed")}</p>
              )}

              {backStatuses.length > 0 && (
                <>
                  <DropdownMenuLabel className={labelClass}>{tc("move_back")}</DropdownMenuLabel>
                  {backStatuses.map((s) => renderItem(s, () => setBackTarget(s), true))}
                  <DropdownMenuSeparator />
                </>
              )}

              {reopenStatuses.length > 0 && (
                <>
                  <DropdownMenuLabel className={labelClass}>{tc("reopen_at")}</DropdownMenuLabel>
                  {reopenStatuses.map((s) => renderItem(s, () => setBackTarget(s), true))}
                  <DropdownMenuSeparator />
                </>
              )}

              {!isOffFlow && currentItem}

              {forwardStatuses.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className={labelClass}>{tc("move_forward")}</DropdownMenuLabel>
                  {forwardStatuses.map((s) => renderItem(s, () => handleForward(s)))}
                </>
              )}

              <DropdownMenuSeparator />
              {sideStatuses.map((s) =>
                s === confirmedStatus ? (
                  <div key={s}>{currentItem}</div>
                ) : (
                  <DropdownMenuItem
                    key={s}
                    onSelect={() => handleSide(s)}
                    className={`${itemClass} ${s === "cancelled" ? "focus:bg-red-50" : ""}`}
                  >
                    {s === "cancelled" ? (
                      <span className="text-sm font-medium text-red-600">{t(s)}</span>
                    ) : (
                      <OrderStatusBadge status={s} />
                    )}
                  </DropdownMenuItem>
                ),
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <StatusBackConfirmDialog
        open={!!backTarget}
        onOpenChange={(open) => !open && setBackTarget(null)}
        fromStatus={confirmedStatus}
        toStatus={backTarget}
        isReopen={isOffFlow}
        releasesBags={releasesBags}
        retakesBags={retakesBags}
        isPending={isPending}
        onConfirm={() => backTarget && runUpdate(backTarget, () => setBackTarget(null))}
      />

      <AssignDriverDialog
        orderId={orderId}
        open={!!assignTarget}
        onOpenChange={(open) => !open && setAssignTarget(null)}
        onSuccess={() => assignTarget && setConfirmedStatus(assignTarget)}
      />

      <DeliveredBagsDialog
        open={deliveredBagsOpen}
        onOpenChange={setDeliveredBagsOpen}
        isPending={isPending}
        onConfirm={handleDeliveredBagsConfirm}
      />

      <CancelOrderDialog orderId={orderId} open={cancelOpen} onOpenChange={setCancelOpen} />
    </>
  );
}
