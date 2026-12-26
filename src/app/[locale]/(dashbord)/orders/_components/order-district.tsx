"use client";

import { useLocale, useTranslations } from "next-intl";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { OrderLocation } from "@/shared/lib/types/orders/order";
import { districtName, otherWrittenDistrict } from "@/shared/lib/utils/order-location";

/**
 * Where the client is, from the point sent with the order: its district and a pin that
 * opens the point on the map. The district written in the address shows under it when
 * it's another one.
 */
export default function OrderDistrict({
  location,
  written,
  align = "center",
  className,
  primaryClassName,
}: {
  location: OrderLocation;
  /** the district written in the address */
  written?: string;
  align?: "center" | "start";
  className?: string;
  primaryClassName?: string;
}) {
  const t = useTranslations("orderLocation");
  const locale = useLocale();
  const name = districtName(location.area, locale);
  const other = otherWrittenDistrict(written, location);

  return (
    <span
      className={cn(
        "inline-flex flex-col min-w-0 leading-tight",
        align === "center" ? "items-center text-center" : "items-start text-start",
        className,
      )}
    >
      <span className="inline-flex max-w-full items-center gap-0.5">
        <a
          href={location.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={t("openMap")}
          aria-label={t("openMap")}
          className="shrink-0 rounded-full p-1 text-[#0C6175] hover:bg-[#0C6175]/10 focus-visible:outline-2 focus-visible:outline-[#0C6175]"
        >
          <MapPin className="w-4 h-4" />
        </a>
        <span
          className={cn(
            "font-bold",
            // the warning is longer than a district: smaller, and it wraps instead of being cut
            name ? cn("truncate text-[#000709]", primaryClassName) : "text-sm whitespace-normal text-amber-700",
          )}
          title={name ?? undefined}
        >
          {name ?? t("outsideZones")}
        </span>
      </span>
      {other && (
        <span className="max-w-full truncate text-xs font-normal text-gray-400" title={other}>
          {t("written", { district: other })}
        </span>
      )}
    </span>
  );
}
