"use client";

import { useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ClientNameFields,
  getClientNames,
  missingNameLanguage,
} from "@/shared/lib/utils/client-name";

/**
 * A client's name: the Arabic one, and the English one smaller under it (or
 * whichever exists). Clients not migrated yet fall back to `name`. With
 * `showMissing`, a badge tells the admin which name still needs filling in.
 */
export default function ClientName({
  client,
  fallback = "—",
  showMissing = false,
  align = "center",
  className,
  primaryClassName,
}: {
  client: ClientNameFields | null | undefined;
  fallback?: string;
  showMissing?: boolean;
  align?: "center" | "start";
  className?: string;
  primaryClassName?: string;
}) {
  const t = useTranslations("clientName");
  const { nameAr, nameEn } = getClientNames(client);
  const primary = nameAr ?? nameEn;
  const secondary = nameAr && nameEn && nameEn !== nameAr ? nameEn : null;
  const missing = showMissing ? missingNameLanguage(client) : null;

  return (
    <span
      className={cn(
        "inline-flex flex-col gap-0.5 min-w-0 leading-tight",
        align === "center" ? "items-center text-center" : "items-start text-start",
        className,
      )}
    >
      <span className={cn("max-w-full truncate", primaryClassName)} dir={primary === nameEn ? "ltr" : "rtl"} title={primary ?? undefined}>
        {primary ?? fallback}
      </span>
      {secondary && (
        <span className="max-w-full truncate text-xs font-normal text-gray-500" dir="ltr" title={secondary}>
          {secondary}
        </span>
      )}
      {missing && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-px text-[11px] font-medium text-amber-700 whitespace-nowrap">
          <Languages className="w-3 h-3 shrink-0" />
          {t(missing === "en" ? "missingEn" : "missingAr")}
        </span>
      )}
    </span>
  );
}
