"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { rangeError, shiftDay } from "@/shared/lib/utils/report-period";
import { Field } from "../../analytics/_components/analytics-filters";

export interface DayRange {
  from: string;
  to: string;
}

const PRESETS = [
  { key: "today", days: 1 },
  { key: "last7", days: 7 },
  { key: "last30", days: 30 },
] as const;

const DATE_INPUT = "h-11 rounded-lg border border-gray-200 px-3 text-sm bg-white w-full sm:w-40";

/** from / to plus today, last 7 days, last 30 days. A range is applied once it is usable. */
export default function RangeFilter({
  value,
  today,
  onChange,
}: {
  value: DayRange;
  today: string;
  onChange: (value: DayRange) => void;
}) {
  const t = useTranslations("QuickBookings.range");
  // what is typed, which may not be a usable range yet
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  // the URL changed from elsewhere (a preset, back button): show it
  if (shown.from !== value.from || shown.to !== value.to) {
    setShown(value);
    setDraft(value);
  }
  const error = rangeError(draft.from, draft.to);

  function update(next: DayRange) {
    setDraft(next);
    if (!rangeError(next.from, next.to)) onChange(next);
  }

  return (
    <div className="flex flex-col lg:flex-row flex-wrap gap-3 lg:items-end">
      <Field label={t("label")}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("label")}>
          {PRESETS.map(({ key, days }) => {
            const from = shiftDay(today, -(days - 1));
            const active = value.from === from && value.to === today;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ from, to: today })}
                className={`h-11 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#0C6175] border-[#0C6175] text-white"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {t(key)}
              </button>
            );
          })}
        </div>
      </Field>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <Field label={t("from")}>
          <input
            type="date"
            aria-label={t("from")}
            value={draft.from}
            max={today}
            onChange={(e) => update({ ...draft, from: e.target.value })}
            className={DATE_INPUT}
          />
        </Field>
        <Field label={t("to")}>
          <input
            type="date"
            aria-label={t("to")}
            value={draft.to}
            max={today}
            onChange={(e) => update({ ...draft, to: e.target.value })}
            className={DATE_INPUT}
          />
        </Field>
        {error && (
          <p role="alert" className="text-xs text-red-600 sm:pb-3.5">
            {t(`errors.${error}`)}
          </p>
        )}
      </div>
    </div>
  );
}
