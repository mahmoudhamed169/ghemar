// The district of an order: the one the server finds from the point the client sent with
// the order (pickupLocation / deliveryLocation), against the one written in the address,
// which is often the district picked at sign-up.
// Only type imports, so it runs under `node --test`.
import type { Address, LocationArea, OrderLocation } from "@/shared/lib/types/orders/order";

/** the area's name in the page's language, or in the other one when it's missing */
export function districtName(area: LocationArea | null | undefined, locale: string) {
  if (!area) return null;
  const names = locale === "ar" ? [area.nameAr, area.name] : [area.name, area.nameAr];
  return names.find(Boolean) || area.code || null;
}

/** letter case and spaces don't make two districts different */
function normalize(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, "").toLowerCase();
}

/**
 * The district written in the address, only when it isn't the point's district.
 * With no point, or a point outside every zone, there is nothing to match: the written one is returned.
 */
export function otherWrittenDistrict(
  written: string | null | undefined,
  location: Pick<OrderLocation, "area"> | null | undefined,
) {
  const text = written?.trim();
  if (!text) return null;
  const area = location?.area;
  const same =
    !!area && [area.nameAr, area.name, area.code].some((name) => normalize(name) === normalize(text));
  return same ? null : text;
}

/** the delivery goes to another address than the pickup's, so the pickup point says nothing about it */
export function deliversElsewhere(pickup: Address | null | undefined, delivery: Address | null | undefined) {
  const from = pickup?.coordinates;
  const to = delivery?.coordinates;
  if (from && to) return from.lat !== to.lat || from.lng !== to.lng;
  return !!pickup?.area && !!delivery?.area && normalize(pickup.area) !== normalize(delivery.area);
}
