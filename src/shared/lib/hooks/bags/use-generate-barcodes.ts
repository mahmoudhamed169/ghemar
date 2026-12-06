import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  generatePackageBarcodesAction,
  GeneratePackageBarcodesBody,
  generateSingleBagsAction,
  GenerateSingleBagsBody,
} from "../../actions/bags/generate-barcodes";

export function useGeneratePackageBarcodes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: GeneratePackageBarcodesBody) => {
      const res = await generatePackageBarcodesAction(body);
      if (!res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: () => {
      toast.success("تم إنشاء أكواد التفعيل بنجاح");
      queryClient.invalidateQueries({ queryKey: ["activation-codes"] });
    },
    // the server's message is already in Arabic and meant for the admin
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : "حدث خطأ أثناء إنشاء أكواد التفعيل");
    },
  });
}

export function useGenerateSingleBags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: GenerateSingleBagsBody) =>
      generateSingleBagsAction(body),
    onSuccess: () => {
      toast.success("تم إنشاء الباركودات بنجاح");
      queryClient.invalidateQueries({ queryKey: ["bags"] });
    },
    onError: () => {
      toast.error("حدث خطأ أثناء إنشاء الباركودات");
    },
  });
}
