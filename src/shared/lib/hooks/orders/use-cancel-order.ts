import { useTransition } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { updateOrderStatusAction } from "../../actions/orders/update-order-status";
import { orderQueryKey } from "./use-order";

export function useCancelOrder() {
  const t = useTranslations("orders.status_changer");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();

  return useMutation({
    mutationFn: (orderId: string) => updateOrderStatusAction(orderId, "cancelled"),
    onSuccess: (result, orderId) => {
      if (!result.success) {
        toast.error(result.message ?? t("cancel_failed"));
        return;
      }
      // 0 for an unpaid express order, a package delivery, or an order cancelled before
      const refunded = result.refundedBags ?? 0;
      toast.success(
        refunded > 0 ? t("cancelled_refunded", { count: refunded }) : t("cancelled"),
      );
      queryClient.invalidateQueries({ queryKey: orderQueryKey(orderId) });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      startTransition(() => router.refresh());
    },
    onError: () => toast.error(t("unexpected_error")),
  });
}
