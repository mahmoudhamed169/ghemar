import { useTransition } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { OrderStatus } from "../../types/orders/order";
import { updateOrderStatusAction } from "../../actions/orders/update-order-status";
import { orderQueryKey } from "./use-order";

export function useUpdateOrderStatus() {
  const t = useTranslations("orders.status_changer");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();

  return useMutation({
    mutationFn: ({
      orderId,
      status,
      deliveredBagsCount,
    }: {
      orderId: string;
      status: OrderStatus;
      deliveredBagsCount?: number;
    }) => updateOrderStatusAction(orderId, status, deliveredBagsCount),
    onSuccess: (result, { orderId }) => {
      if (!result.success) {
        toast.error(result.message ?? t("failed"));
        return;
      }
      const released = result.releasedBags ?? 0;
      const message = result.message ?? t("success");
      toast.success(
        released > 0 ? `${message} — ${t("released_bags", { count: released })}` : message,
      );
      queryClient.invalidateQueries({ queryKey: orderQueryKey(orderId) });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      // the orders list is rendered on the server
      startTransition(() => router.refresh());
    },
    onError: () => toast.error(t("unexpected_error")),
  });
}
