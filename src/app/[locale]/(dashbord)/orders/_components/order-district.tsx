"use client";

import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { OrderLocation } from "@/shared/lib/types/orders/order";
import { districtName } from "@/shared/lib/utils/order-location";

/** The district of the point the client sent with the order. The name itself opens the point on the map. */
export default function OrderDistrict({
  location,
  className,
}: {
  location: OrderLocation;
  className?: string;
}) {
  const t = useTranslations("orderLocation");
  const locale = useLocale();
  const name = districtName(location.area, locale);
  const text = name ?? t("outsideZones");

  return (
    <a
      href={location.mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={`${text} — ${t("openMap")}`}
      className={cn(
        "max-w-full font-bold hover:underline",
        name && "truncate text-[#000709] hover:text-[#0C6175]",
        className,
        // longer than a district's name: it wraps instead of widening the table
        !name && "text-sm whitespace-normal text-amber-700",
      )}
    >
      {text}
    </a>
  );
}
