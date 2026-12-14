"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import type * as Leaflet from "leaflet";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { LatLng, OrderLegKey, OrderRoute } from "@/shared/lib/types/tracking/tracking";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDateTime, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import {
  badgeHtml,
  EVENT_COLORS,
  eventKind,
  playheadHtml,
  STOP_COLOR,
} from "../../../route/_components/route-markers";
import { isDashed, PHASE_COLORS } from "./leg-style";

const svg = (paths: string) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const HOME = svg('<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9.5 21v-7h5v7"/>');
const WASHER = svg(
  '<rect x="3.5" y="2.5" width="17" height="19" rx="2"/><circle cx="12" cy="13.5" r="4.5"/><path d="M7 6h3"/>',
);
const PLACE_COLOR = "#111827";

const at = (point: LatLng): [number, number] => [point.lat, point.lng];
const samePlace = (a: LatLng, b: LatLng) =>
  Math.abs(a.lat - b.lat) < 0.0002 && Math.abs(a.lng - b.lng) < 0.0002;

export default function OrderRouteMap({ route, hidden }: { route: OrderRoute; hidden: OrderLegKey[] }) {
  const t = useTranslations("Tracking.order");
  const tRoute = useTranslations("Tracking.route");
  const tStatus = useTranslations("orders.status");
  const locale = useLocale();

  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useLeafletMap(containerRef);
  const drawnRef = useRef<{ map: Leaflet.Map; layer: Leaflet.LayerGroup } | null>(null);

  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    const firstDraw = drawnRef.current?.map !== map;
    const layer =
      drawnRef.current?.map === map ? drawnRef.current.layer : L.layerGroup().addTo(map);
    drawnRef.current = { map, layer };
    layer.clearLayers();

    const icon = (html: string, size: number) =>
      L.divIcon({ html, className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

    for (const leg of route.legs) {
      if (hidden.includes(leg.key) || !leg.points.length) continue;
      L.polyline(leg.points.map(at), {
        color: PHASE_COLORS[leg.phase],
        weight: 5,
        opacity: 0.85,
        ...(isDashed(leg.key) && { dashArray: "8 12" }),
      })
        .bindTooltip(
          `<b>${escapeHtml(t(`legs.${leg.key}`))}</b><br/>${escapeHtml(leg.driver.name)}`,
          { sticky: true },
        )
        .addTo(layer);

      for (const stop of leg.stops) {
        L.marker(at(stop), { icon: icon(badgeHtml(STOP_COLOR, "P", 22), 22) })
          .bindTooltip(
            tRoute("stopLabel", {
              minutes: formatNumber(stop.durationMinutes, locale),
              from: formatRiyadhTime(stop.from, locale) ?? "",
              to: formatRiyadhTime(stop.to, locale) ?? "",
            }),
          )
          .addTo(layer);
      }

      // where the driver is now
      if (leg.inProgress) {
        const last = leg.points[leg.points.length - 1];
        L.marker(at(last), { icon: icon(playheadHtml(), 22), zIndexOffset: 2000 })
          .bindTooltip(
            `${escapeHtml(leg.driver.name)} · ${formatRiyadhTime(last.recordedAt, locale) ?? ""}`,
          )
          .addTo(layer);
      }
    }

    for (const event of route.events) {
      if (!event.location) continue;
      const kind = eventKind(event.status);
      const size = kind === "other" ? 18 : 26;
      const glyph = kind === "pickup" ? "↑" : kind === "delivery" ? "✓" : "•";
      L.marker(at(event.location), {
        icon: icon(badgeHtml(EVENT_COLORS[kind], glyph, size), size),
        zIndexOffset: kind === "other" ? 400 : 800,
      })
        .bindTooltip(
          `<b>${escapeHtml(tStatus(event.status))}</b><br/>${formatRiyadhDateTime(event.at, locale) ?? ""}`,
        )
        .addTo(layer);
    }

    // under the events, which often happen at the very same spot
    const { pickup, delivery, laundry } = route.places;
    const places: { point: LatLng; html: string; label: string }[] = [];
    if (pickup && delivery && samePlace(pickup, delivery)) {
      places.push({ point: pickup, html: HOME, label: t("client") });
    } else {
      if (pickup) places.push({ point: pickup, html: HOME, label: t("clientPickup") });
      if (delivery) places.push({ point: delivery, html: HOME, label: t("clientDelivery") });
    }
    if (laundry) {
      const name = locale === "ar" ? laundry.nameAr || laundry.name : laundry.name;
      places.push({ point: laundry, html: WASHER, label: `${t("laundry")} · ${name}` });
    }
    for (const { point, html, label } of places) {
      L.marker(at(point), { icon: icon(badgeHtml(PLACE_COLOR, html, 36), 36) })
        .bindTooltip(escapeHtml(label))
        .addTo(layer);
    }

    // once: the 20 s refresh and the checkboxes must not move the map under the admin
    if (firstDraw) {
      const all = [
        ...route.legs.flatMap((leg) => leg.points),
        ...route.events.flatMap((event) => event.location ?? []),
        ...places.map(({ point }) => point),
      ].map(at);
      if (all.length) map.fitBounds(L.latLngBounds(all), { padding: [40, 40], maxZoom: 16 });
    }
  }, [leaflet, route, hidden, locale, t, tRoute, tStatus]);

  return (
    <div className="relative h-full">
      <div ref={containerRef} dir="ltr" className="absolute inset-0 z-0" />
    </div>
  );
}
