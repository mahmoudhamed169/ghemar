"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  useQuickBookingSettings,
  useUpdateQuickBookingSettings,
} from "@/shared/lib/hooks/quick-bookings/use-quick-bookings";
import {
  QUICK_BOOKING_PAGE_URL,
  QuickBookingSettings as Settings,
} from "@/shared/lib/types/quick-bookings/quick-booking";
import { LoadError } from "../../../analytics/_components/analytics-filters";

const INPUT =
  "w-full h-11 px-4 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition";

const CAMPAIGN_EXAMPLE = `${QUICK_BOOKING_PAGE_URL}/?utm_source=tiktok&utm_campaign=اسم_الحملة`;

function CopyLink({ url, label }: { url: string; label: string }) {
  const t = useTranslations("QuickBookings.settings");
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">{label}</span>
      <div className="flex items-center gap-2">
        <code dir="ltr" className="flex-1 min-w-0 truncate rounded-xl bg-gray-50 border border-gray-100 px-3 py-2.5 text-sm text-gray-700">
          {url}
        </code>
        <button
          type="button"
          title={t("copy")}
          aria-label={t("copy")}
          onClick={() =>
            navigator.clipboard
              .writeText(url)
              .then(() => toast.success(t("copied")))
              .catch(() => toast.error(t("copyError")))
          }
          className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
        >
          <Copy size={16} />
        </button>
      </div>
    </div>
  );
}

export default function QuickBookingSettings() {
  const t = useTranslations("QuickBookings.settings");
  const { data, isLoading, isError, error, refetch } = useQuickBookingSettings();
  const { mutate, isPending } = useUpdateQuickBookingSettings(t("saved"));
  // null = not edited, the saved value is shown
  const [number, setNumber] = useState<string | null>(null);
  const [pixel, setPixel] = useState<string | null>(null);

  if (isError) return <LoadError message={error.message} onRetry={() => refetch()} />;
  if (isLoading || !data) return <div className="h-40 rounded-xl bg-gray-50 animate-pulse" />;

  const changes: Partial<Settings> = {};
  if (number !== null && number.trim() !== data.whatsappNumber) changes.whatsappNumber = number.trim();
  if (pixel !== null && pixel.trim() !== data.tiktokPixelId) changes.tiktokPixelId = pixel.trim();
  const dirty = Object.keys(changes).length > 0;

  function save(next: Partial<Settings>, after?: () => void) {
    mutate(next, { onSuccess: after });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-medium text-[#000709]">{t("enabled")}</h3>
            <p className="text-[13px] leading-relaxed text-[#6A7282]">{t("enabledHint")}</p>
          </div>
          <Switch
            checked={data.enabled}
            onCheckedChange={(enabled) => save({ enabled })}
            disabled={isPending}
            aria-label={t("enabled")}
          />
        </div>
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-medium text-[#000709]">{t("tiktokEnabled")}</h3>
            <p className="text-[13px] leading-relaxed text-[#6A7282]">{t("tiktokEnabledHint")}</p>
          </div>
          <Switch
            checked={data.tiktokEnabled}
            onCheckedChange={(tiktokEnabled) => save({ tiktokEnabled })}
            disabled={isPending}
            aria-label={t("tiktokEnabled")}
          />
        </div>
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (dirty)
            save(changes, () => {
              setNumber(null);
              setPixel(null);
            });
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="qb-whatsapp" className="text-sm font-medium text-gray-700">
              {t("whatsappNumber")}
            </label>
            <input
              id="qb-whatsapp"
              type="tel"
              dir="ltr"
              required
              value={number ?? data.whatsappNumber}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="9665xxxxxxxx"
              className={INPUT}
            />
            <p className="text-xs text-gray-500">{t("whatsappNumberHint")}</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="qb-pixel" className="text-sm font-medium text-gray-700">
              {t("tiktokPixelId")}
            </label>
            <input
              id="qb-pixel"
              dir="ltr"
              value={pixel ?? data.tiktokPixelId}
              onChange={(e) => setPixel(e.target.value)}
              className={INPUT}
            />
            <p className="text-xs text-gray-500">{t("tiktokPixelIdHint")}</p>
          </div>
        </div>
        <button
          type="submit"
          disabled={!dirty || isPending}
          className="inline-flex items-center gap-2 bg-[#0C6175] hover:bg-[#0a5464] text-white text-sm font-medium px-10 py-3 rounded-xl transition disabled:opacity-60"
        >
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {t("save")}
        </button>
      </form>

      <div className="border-t border-gray-100 pt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <CopyLink url={QUICK_BOOKING_PAGE_URL} label={t("pageLink")} />
          <a
            href={QUICK_BOOKING_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0C6175] hover:underline"
          >
            <ExternalLink size={14} />
            {t("openPage")}
          </a>
        </div>
        <div className="space-y-1.5">
          <CopyLink url={CAMPAIGN_EXAMPLE} label={t("campaignExample")} />
          <p className="text-xs text-gray-500">{t("campaignHint")}</p>
        </div>
      </div>
    </div>
  );
}
