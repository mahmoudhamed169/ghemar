import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreatePromoCodeBody } from "../../types/promocode/create-promo-code";
import { createPromoCodeAction } from "../../actions/promocode/create-promo-code";


export function useCreatePromoCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: CreatePromoCodeBody) => {
      const res = await createPromoCodeAction(body);
      if (!res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: () => {
      toast.success("تم إضافة كود الخصم بنجاح");
      queryClient.invalidateQueries({ queryKey: ["promo-codes"] });
    },
    onError: (error) => {
      toast.error(error.message || "حدث خطأ أثناء إضافة الكود، حاول مرة أخرى");
    },
  });
}
