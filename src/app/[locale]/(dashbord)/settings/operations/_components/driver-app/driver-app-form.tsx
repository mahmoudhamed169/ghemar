"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminPut, AdminApiError } from "@/shared/lib/utils/admin-api";
import {
  DriverAppSettings,
  DriverAppSettingsResponse,
} from "@/shared/lib/types/analytics/analytics";

function isValidThreshold(text: string) {
  if (!/^\d+$/.test(text.trim())) return false;
  const n = Number(text);
  return n >= 0 && n <= 600;
}

export default function DriverAppForm({ initialData }: { initialData: DriverAppSettings }) {
  const t = useTranslations("Settings.driverApp");
  // what the server last confirmed
  const [saved, setSaved] = useState(initialData);
  const [threshold, setThreshold] = useState(String(initialData.lateThresholdMinutes));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const thresholdValid = isValidThreshold(threshold);
  const thresholdChanged = thresholdValid && Number(threshold) !== saved.lateThresholdMinutes;

  // only the field that changed is sent, so another admin's change to the other one survives
  function save(next: Partial<DriverAppSettings>, after?: () => void) {
    startTransition(async () => {
      try {
        const res = await adminPut<DriverAppSettingsResponse>("settings/driver-app", next);
        setSaved(res.data);
        setThreshold(String(res.data.lateThresholdMinutes));
        toast.success(t("saved"));
        after?.();
      } catch (error) {
        // a 400 carries the reason in its message
        toast.error(error instanceof AdminApiError && error.status === 400 ? error.message : t("error"));
      }
    });
  }

  function handleSwitch(enabled: boolean) {
    // turning it on needs a confirmation; turning it off is saved straight away
    if (enabled) setConfirmOpen(true);
    else save({ scheduledOrdersInApp: false });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5 space-y-3">
        <label htmlFor="late-threshold" className="block text-sm font-medium text-[#000709]">
          {t("lateThreshold")}
        </label>
        <div className="flex items-center gap-3">
          <input
            id="late-threshold"
            type="number"
            inputMode="numeric"
            min={0}
            max={600}
            step={1}
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            aria-invalid={!thresholdValid}
            aria-describedby="late-threshold-hint"
            className="w-28 h-11 rounded-xl border border-gray-200 bg-white px-3 text-center text-lg font-bold tabular-nums aria-invalid:border-red-400"
          />
          <span className="text-sm text-gray-600">{t("minutesSuffix")}</span>
          <button
            type="button"
            disabled={!thresholdChanged || isPending}
            onClick={() => save({ lateThresholdMinutes: Number(threshold) })}
            className="ms-auto h-11 px-5 rounded-xl bg-[#0F766E] text-white text-sm font-medium disabled:opacity-50"
          >
            {isPending ? t("saving") : t("save")}
          </button>
        </div>
        <p
          id="late-threshold-hint"
          className={`text-xs ${thresholdValid ? "text-gray-500" : "text-red-600"}`}
        >
          {thresholdValid ? t("lateThresholdHint") : t("lateThresholdInvalid")}
        </p>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5 flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h3 className="text-sm font-medium text-[#000709]">{t("scheduledOrdersInApp")}</h3>
          <p className="text-[13px] leading-relaxed text-[#6A7282]">{t("scheduledOrdersInAppDescription")}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isPending && <Loader2 className="w-4 h-4 animate-spin text-gray-400" aria-hidden />}
          <Switch
            checked={saved.scheduledOrdersInApp}
            onCheckedChange={handleSwitch}
            disabled={isPending}
            aria-label={t("scheduledOrdersInApp")}
          />
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            {/* the dialog's close button sits on the physical right: keep the title clear of it */}
            <DialogTitle className="pe-8 rtl:pe-0 rtl:ps-8">{t("confirmTitle")}</DialogTitle>
            <DialogDescription className="leading-relaxed">{t("confirmBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="h-10 px-4 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                save({ scheduledOrdersInApp: true }, () => setConfirmOpen(false))
              }
              className="h-10 px-4 rounded-xl bg-[#0F766E] text-white text-sm font-medium disabled:opacity-60 inline-flex items-center gap-2"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("confirm")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
