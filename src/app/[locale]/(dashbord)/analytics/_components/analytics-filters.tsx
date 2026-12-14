"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCities } from "@/shared/lib/hooks/cities/use-cities";
import { useDrivers } from "@/shared/lib/hooks/drivers/use-drivers";

const ALL = "all";

export const PERIOD_PRESETS = [
  { days: 7, label: "days7" },
  { days: 30, label: "days30" },
  { days: 90, label: "days90" },
  { days: 365, label: "year" },
] as const;

export type PeriodDays = (typeof PERIOD_PRESETS)[number]["days"];

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">{label}</span>
      {children}
    </div>
  );
}

/** 7 days / 30 days / 90 days / year */
export function PeriodPresets({
  value,
  onChange,
}: {
  value: PeriodDays;
  onChange: (days: PeriodDays) => void;
}) {
  const t = useTranslations("Analytics.common");
  return (
    <Field label={t("period")}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("period")}>
        {PERIOD_PRESETS.map(({ days, label }) => (
          <button
            key={days}
            type="button"
            aria-pressed={value === days}
            onClick={() => onChange(days)}
            className={`h-11 px-4 rounded-lg border text-sm font-semibold transition-colors ${
              value === days
                ? "bg-[#0C6175] border-[#0C6175] text-white"
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
    </Field>
  );
}

export function CitySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (cityId: string) => void;
}) {
  const t = useTranslations("Analytics.common");
  const locale = useLocale();
  const { data } = useCities();
  return (
    <Field label={t("city")}>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger className="w-full sm:w-52 !h-11 bg-white">
          <SelectValue placeholder={t("allCities")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allCities")}</SelectItem>
          {(data?.data ?? []).map((city) => (
            <SelectItem key={city._id} value={city._id}>
              {locale === "ar" ? city.nameAr || city.name : city.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** the areas of the chosen city, or of every city when none is chosen */
export function AreaSelect({
  cityId,
  value,
  onChange,
}: {
  cityId: string;
  value: string;
  onChange: (areaCode: string) => void;
}) {
  const t = useTranslations("Analytics.common");
  const locale = useLocale();
  const { data } = useCities();
  const areas = (data?.data ?? [])
    .filter((city) => !cityId || city._id === cityId)
    .flatMap((city) => city.areas ?? []);
  return (
    <Field label={t("area")}>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger className="w-full sm:w-52 !h-11 bg-white">
          <SelectValue placeholder={t("allAreas")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allAreas")}</SelectItem>
          {areas.map((area) => (
            <SelectItem key={area._id ?? area.code} value={area.code}>
              {locale === "ar" ? area.nameAr || area.name : area.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function DriverSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (driverId: string) => void;
}) {
  const t = useTranslations("Analytics.common");
  const { data } = useDrivers({ limit: 200 });
  return (
    <Field label={t("driver")}>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger className="w-full sm:w-56 !h-11 bg-white">
          <SelectValue placeholder={t("allDrivers")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allDrivers")}</SelectItem>
          {(data?.data ?? []).map((driver) => (
            <SelectItem key={driver._id} value={driver._id}>
              {driver.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** an inline error with a retry button */
export function LoadError({ onRetry, message }: { onRetry: () => void; message?: string }) {
  const t = useTranslations("Analytics.common");
  return (
    <div className="bg-white rounded-xl border border-red-100 px-4 py-3 text-sm text-red-700 flex items-center gap-3">
      {message || t("loadError")}
      <button type="button" onClick={onRetry} className="font-semibold underline">
        {t("retry")}
      </button>
    </div>
  );
}
