import type { DriverLocation } from "@/shared/lib/types/tracking/tracking";

export type DriverTone = "online" | "stale" | "offline";

/** offline wins over stale: an offline driver's location is old anyway */
export function driverTone(driver: DriverLocation): DriverTone {
  if (!driver.isOnline) return "offline";
  if (driver.isStale) return "stale";
  return "online";
}

export const TONE_COLORS: Record<DriverTone, string> = {
  online: "#16A34A",
  stale: "#9CA3AF",
  offline: "rgba(17, 24, 39, 0.45)",
};

export const LATE_RING = "#DC2626";

/** the driver is moving when faster than 1 m/s */
export function isMoving(driver: DriverLocation) {
  const loc = driver.lastLocation;
  return !!loc && (loc.speed ?? 0) > 1 && typeof loc.heading === "number";
}

/**
 * The marker's HTML (a Leaflet divIcon): a dot in the driver's colour, a red
 * ring when one of the driver's orders is late, and an arrow pointing where
 * the driver is heading while moving.
 */
export function driverMarkerHtml(driver: DriverLocation, selected: boolean) {
  const color = TONE_COLORS[driverTone(driver)];
  const late = driver.lateOrdersCount > 0;
  const size = selected ? 24 : 20;
  const ring = late ? `3px solid ${LATE_RING}` : "3px solid #FFFFFF";
  const halo = selected ? "0 0 0 4px rgba(12,97,117,0.35)," : "";
  const arrow = isMoving(driver)
    ? `<div style="position:absolute;inset:0;transform:rotate(${driver.lastLocation!.heading}deg);">
         <div style="position:absolute;left:50%;top:-9px;transform:translateX(-50%);width:0;height:0;
           border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:10px solid ${color === TONE_COLORS.offline ? "#374151" : color};"></div>
       </div>`
    : "";
  return `<div style="position:relative;width:${size}px;height:${size}px;">
    ${arrow}
    <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:${ring};
      box-shadow:${halo}0 1px 4px rgba(0,0,0,0.35);box-sizing:border-box;"></div>
  </div>`;
}
