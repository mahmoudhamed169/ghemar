import { QUICK_BOOKING_SOURCES } from "@/shared/lib/types/quick-bookings/quick-booking";

/** a known source by its name; any other value as it came */
export function sourceLabel(source: string | null | undefined, t: (key: string) => string) {
  if (!source) return "—";
  return (QUICK_BOOKING_SOURCES as readonly string[]).includes(source) ? t(`sources.${source}`) : source;
}
