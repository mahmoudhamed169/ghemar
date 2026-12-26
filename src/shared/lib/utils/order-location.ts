// The district of an order: the one the server finds from the point the client sent with
// the order (pickupLocation / deliveryLocation), against the one written in the address,
// which is often the district picked at sign-up.
// Only type imports, so it runs under `node --test`.
import type { Address, OrderLocation } from "@/shared/lib/types/orders/order";

type Place = Pick<OrderLocation, "district" | "area">;

/**
 * The district of a point in the page's language, or in the other one when it's missing. A delivery
 * zone is never shown as a district, except on a server that doesn't send districts yet.
 */
export function districtName(location: Place | null | undefined, locale: string) {
  const place = location?.district === undefined ? location?.area : location.district;
  if (!place) return null;
  const names = locale === "ar" ? [place.nameAr, place.name] : [place.name, place.nameAr];
  return names.find(Boolean) || null;
}

/** letter case, spaces and a leading "حي" don't make two districts different */
function normalize(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .replace(/^(?:حي|حى)\s+/, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * The district written in the address, only when it isn't the point's district.
 * With no point, or a point in no known place, there is nothing to match: the written one is returned.
 */
export function otherWrittenDistrict(
  written: string | null | undefined,
  location: Place | null | undefined,
) {
  const text = written?.trim();
  if (!text) return null;
  const names = location?.district
    ? [location.district.nameAr, location.district.name]
    : [location?.area?.nameAr, location?.area?.name, location?.area?.code];
  return names.some((name) => name && normalize(name) === normalize(text)) ? null : text;
}

/** the delivery goes to another address than the pickup's, so the pickup point says nothing about it */
export function deliversElsewhere(pickup: Address | null | undefined, delivery: Address | null | undefined) {
  const from = pickup?.coordinates;
  const to = delivery?.coordinates;
  if (from && to) return from.lat !== to.lat || from.lng !== to.lng;
  return !!pickup?.area && !!delivery?.area && normalize(pickup.area) !== normalize(delivery.area);
}
