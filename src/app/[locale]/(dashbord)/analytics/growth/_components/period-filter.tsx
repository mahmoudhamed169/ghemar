"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Field } from "../../_components/analytics-filters";
import { Period, PERIODS, rangeError } from "@/shared/lib/utils/report-period";

interface Value {
  period: Period;
  from: string;
  to: string;
}

const DATE_INPUT = "h-11 rounded-lg border border-gray-200 px-3 text-sm bg-white w-full sm:w-40";

/** the custom dates: typed freely, applied once they make a usable range */
function CustomRange({
  value,
  today,
  onChange,
}: {
  value: Value;
  today: string;
  onChange: (value: Value) => void;
}) {
  const t = useTranslations("Growth.period");
  const [draft, setDraft] = useState({ from: value.from, to: value.to });
  const error = rangeError(draft.from, draft.to);

  function update(next: { from: string; to: string }) {
    setDraft(next);
    if (!rangeError(next.from, next.to)) onChange({ period: "custom", ...next });
  }

  return (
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
  );
}

export default function PeriodFilter({
  value,
  today,
  onChange,
}: {
  value: Value;
  today: string;
  onChange: (value: Value) => void;
}) {
  const t = useTranslations("Growth.period");

  return (
    <div className="flex flex-col lg:flex-row flex-wrap gap-3 lg:items-end">
      <Field label={t("label")}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("label")}>
          {PERIODS.map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={value.period === period}
              onClick={() =>
                onChange({
                  period,
                  from: value.from,
                  // "this month" runs to its last day; a custom range starts up to today
                  to: value.to > today ? today : value.to,
                })
              }
              className={`h-11 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                value.period === period
                  ? "bg-[#0C6175] border-[#0C6175] text-white"
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {t(period)}
            </button>
          ))}
        </div>
      </Field>
      {value.period === "custom" && (
        <CustomRange value={value} today={today} onChange={onChange} />
      )}
    </div>
  );
}
