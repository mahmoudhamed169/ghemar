"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ActivationRulesPatch,
  updateActivationBatchAction,
  updateActivationCodeAction,
} from "@/shared/lib/actions/bags/manage-codes";
import {
  ActivationCodePackage,
  ActivationCodeRules,
} from "@/shared/lib/types/bags/activation-code";
import CodeRulesFields, { RulesForm, rulesToForm, validateRulesForm } from "./code-rules-fields";

type Target =
  | { kind: "code"; id: string; code: string; useCount: number }
  | { kind: "batch"; batchId: string; count: number };

interface EditCodeRulesButtonProps {
  target: Target;
  /** current rules (older codes: defaults already applied) */
  initial: ActivationCodeRules;
  /** packages already on the code(s), for their names */
  knownPackages: ActivationCodePackage[];
  compact?: boolean;
}

/** Only the fields that changed */
function diffRules(before: ActivationCodeRules, after: ActivationCodeRules): ActivationRulesPatch {
  const patch: ActivationRulesPatch = {};
  const same = (a: string[], b: string[]) =>
    a.length === b.length && [...a].sort().join() === [...b].sort().join();
  if (!same(before.packageIds, after.packageIds)) patch.packageIds = after.packageIds;
  if (before.maxUses !== after.maxUses) patch.maxUses = after.maxUses;
  if (before.maxUsesPerUser !== after.maxUsesPerUser) patch.maxUsesPerUser = after.maxUsesPerUser;
  return patch;
}

// Edit the packages and number of uses of one activation code or a whole batch
export default function EditCodeRulesButton({
  target,
  initial,
  knownPackages,
  compact,
}: EditCodeRulesButtonProps) {
  const t = useTranslations("Bags.edit");
  const tRules = useTranslations("Bags.rules");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RulesForm>(() => rulesToForm(initial));
  const [confirming, setConfirming] = useState<ActivationRulesPatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isBatch = target.kind === "batch";

  const openDialog = () => {
    setForm(rulesToForm(initial));
    setConfirming(null);
    setError(null);
    setOpen(true);
  };

  const submit = (patch: ActivationRulesPatch) => {
    startTransition(async () => {
      try {
        const res =
          target.kind === "batch"
            ? await updateActivationBatchAction(target.batchId, patch)
            : await updateActivationCodeAction(target.id, patch);
        if (!res.success) {
          // the server's Arabic message, shown as it is
          setConfirming(null);
          setError(res.message);
          toast.error(res.message);
          return;
        }
        toast.success(isBatch ? t("batchSuccess") : t("success"));
        setOpen(false);
        router.refresh();
      } catch {
        toast.error(t("error"));
      }
    });
  };

  const handleSave = () => {
    const usedCount = target.kind === "code" ? target.useCount : 0; // a batch is checked by the server
    const result = validateRulesForm(form, tRules, usedCount);
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setError(null);
    const patch = diffRules(initial, result.rules);
    if (Object.keys(patch).length === 0) {
      toast.info(t("noChanges"));
      return;
    }
    if (isBatch) setConfirming(patch);
    else submit(patch);
  };

  const label = isBatch ? t("batchButton") : t("button");

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={openDialog}
        className="gap-1.5 text-sm border-[#0C6175]/30 text-[#0C6175] hover:bg-[#0C6175]/5"
        title={label}
      >
        <Pencil size={14} />
        {!compact && label}
      </Button>

      <Dialog open={open} onOpenChange={(v) => !isPending && setOpen(v)}>
        <DialogContent className="p-0 gap-0 flex flex-col overflow-hidden w-[calc(100%-2rem)] max-w-115 max-h-[90dvh] rounded-2xl" dir="rtl">
          <DialogHeader className="px-4 sm:px-6 py-4 border-b border-border/60 shrink-0">
            <DialogTitle className="text-[16px] font-semibold text-right mt-3">
              {confirming ? t("confirmTitle") : isBatch ? t("batchTitle") : t("codeTitle")}
            </DialogTitle>
            <p className="text-[12px] text-muted-foreground text-right" dir="auto">
              {target.kind === "batch"
                ? t("batchSubtitle", { batchId: target.batchId, count: target.count })
                : t("codeSubtitle", { code: target.code, used: target.useCount })}
            </p>
          </DialogHeader>

          {confirming ? (
            <div className="px-4 sm:px-6 py-6 flex flex-col items-center gap-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                {t("confirmBatch", { count: target.kind === "batch" ? target.count : 1 })}
              </p>
              <div className="flex gap-3 w-full">
                <Button
                  onClick={() => submit(confirming)}
                  disabled={isPending}
                  className="flex-1 h-11 bg-[#0C6175] hover:bg-[#097188] text-white rounded-xl"
                >
                  {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : t("confirm")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setConfirming(null)}
                  disabled={isPending}
                  className="flex-1 h-11 rounded-xl"
                >
                  {t("back")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 flex flex-col gap-4">
              <CodeRulesFields
                value={form}
                onChange={(next) => {
                  setForm(next);
                  setError(null);
                }}
                knownPackages={knownPackages}
                disabled={isPending}
              />

              <p className="text-[11px] text-muted-foreground leading-snug">{t("futureOnly")}</p>

              {error && (
                <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <Button
                  onClick={handleSave}
                  disabled={isPending}
                  className="flex-1 h-11 bg-[#0C6175] hover:bg-[#097188] text-white rounded-xl"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t("saving")}
                    </>
                  ) : (
                    t("save")
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={isPending}
                  className="flex-1 h-11 rounded-xl"
                >
                  {t("cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
