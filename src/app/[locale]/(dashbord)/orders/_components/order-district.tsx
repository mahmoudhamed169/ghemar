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
  const name = districtName(location, locale);
  const outside = !location.area;
  const text = name ?? t(outside ? "outsideZones" : "unknownDistrict");

  return (
    <a
      href={location.mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={[text, name && outside && t("outsideZones"), t("openMap")].filter(Boolean).join(" — ")}
      className={cn(
        "max-w-full font-bold hover:underline",
        outside ? "text-amber-700" : "text-[#000709] hover:text-[#0C6175]",
        className,
        // the texts are longer than a district's name: they wrap instead of widening the table
        name ? "truncate" : "text-sm whitespace-normal",
      )}
    >
      {text}
    </a>
  );
}
