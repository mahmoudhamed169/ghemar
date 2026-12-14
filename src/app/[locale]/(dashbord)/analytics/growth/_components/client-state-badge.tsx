"use client";

import { useTranslations } from "next-intl";
import { ClientState } from "@/shared/lib/types/analytics/growth";

const STYLES: Record<ClientState, string> = {
  current: "bg-emerald-50 text-emerald-700 border-emerald-200",
  gift_only: "bg-violet-50 text-violet-700 border-violet-200",
  finishing: "bg-blue-50 text-blue-700 border-blue-200",
  former: "bg-red-50 text-red-700 border-red-200",
  gift_finished: "bg-amber-50 text-amber-700 border-amber-200",
  registered: "bg-gray-50 text-gray-600 border-gray-200",
};

export default function ClientStateBadge({ state }: { state: ClientState }) {
  const t = useTranslations("Growth.states");
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STYLES[state] ?? STYLES.registered}`}
    >
      {t(`${state}.name`)}
    </span>
  );
}
