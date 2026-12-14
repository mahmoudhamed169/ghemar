"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type * as Leaflet from "leaflet";
import { Bug, Clock, Gauge, Loader2, MapPin, Milestone, Pause, Play, Timer } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { useDrivers } from "@/shared/lib/hooks/drivers/use-drivers";
import { useDriverRoute } from "@/shared/lib/hooks/tracking/use-tracking";
import { RouteEvent } from "@/shared/lib/types/tracking/tracking";
import { formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { positionAt, riyadhDayRange, riyadhToday } from "@/shared/lib/utils/tracking-math";
import {
  badgeHtml,
  EVENT_COLORS,
  eventKind,
  playheadHtml,
  ROUTE_COLOR,
  STOP_COLOR,
} from "./route-markers";

const SPEEDS = [1, 10, 60] as const;
const TICK_MS = 200;

export default function RouteViewer() {
  const t = useTranslations("Tracking.route");
  const tc = useTranslations("Tracking.common");
  const tStatus = useTranslations("orders.status");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const driverId = searchParams.get("driverId");
  const today = riyadhToday();
  const day = searchParams.get("date") || today;
  const range = riyadhDayRange(day);
  const [raw, setRaw] = useState(false);

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`);
  }

  const { data: driversRes } = useDrivers({ limit: 200 });
  const drivers = driversRes?.data ?? [];

  const { data, isLoading, isFetching, isError, refetch } = useDriverRoute({
    driverId,
    from: range?.from ?? null,
    to: range?.to ?? null,
    raw,
  });
  const route = data?.data;
  const points = useMemo(() => route?.points ?? [], [route]);
  const startMs = points.length ? Date.parse(points[0].recordedAt) : 0;
  const endMs = points.length ? Date.parse(points[points.length - 1].recordedAt) : 0;

  // ── playback ──
  const [time, setTime] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(10);
  const current = time === null ? startMs : Math.min(Math.max(time, startMs), endMs);

  // a new route starts from its beginning
  const routeKey = `${driverId}|${day}|${raw}|${startMs}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey);
    setTime(null);
    setPlaying(false);
  }

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTime((prev) => {
        const next = (prev ?? startMs) + TICK_MS * speed;
        if (next >= endMs) {
          setPlaying(false);
          return endMs;
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [playing, speed, startMs, endMs]);

  // ── map ──
  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useLeafletMap(containerRef);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const playheadRef = useRef<Leaflet.Marker | null>(null);

  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    layerRef.current ??= L.layerGroup().addTo(map);
    const layer = layerRef.current;
    layer.clearLayers();
    playheadRef.current = null;
    if (!route || !points.length) return;

    const icon = (html: string, size: number) =>
      L.divIcon({ html, className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
    const latlngs = points.map((p) => [p.lat, p.lng] as [number, number]);
    const line = L.polyline(latlngs, { color: ROUTE_COLOR, weight: 4, opacity: 0.85 }).addTo(layer);

    if (raw) {
      for (const p of points) {
        L.circleMarker([p.lat, p.lng], { radius: 2.5, color: "#111827", weight: 1, fillOpacity: 0.7 })
          .bindTooltip(formatRiyadhTime(p.recordedAt, locale) ?? "")
          .addTo(layer);
      }
    }

    const first = points[0];
    const last = points[points.length - 1];
    L.marker([first.lat, first.lng], { icon: icon(badgeHtml("#16A34A", "▶", 26), 26) })
      .bindTooltip(`${t("start")} · ${formatRiyadhTime(first.recordedAt, locale)}`)
      .addTo(layer);
    L.marker([last.lat, last.lng], { icon: icon(badgeHtml("#111827", "■", 26), 26) })
      .bindTooltip(`${t("end")} · ${formatRiyadhTime(last.recordedAt, locale)}`)
      .addTo(layer);

    for (const stop of route.stats.stops) {
      L.marker([stop.lat, stop.lng], { icon: icon(badgeHtml(STOP_COLOR, "P", 24), 24) })
        .bindTooltip(
          t("stopLabel", {
            minutes: formatNumber(stop.durationMinutes, locale),
            from: formatRiyadhTime(stop.from, locale) ?? "",
            to: formatRiyadhTime(stop.to, locale) ?? "",
          }),
        )
        .addTo(layer);
    }

    for (const event of route.events) {
      if (!event.location) continue;
      const kind = eventKind(event.status);
      const size = kind === "other" ? 20 : 28;
      const glyph = kind === "pickup" ? "↑" : kind === "delivery" ? "✓" : "•";
      L.marker([event.location.lat, event.location.lng], {
        icon: icon(badgeHtml(EVENT_COLORS[kind], glyph, size), size),
        zIndexOffset: kind === "other" ? 0 : 400,
      })
        .bindTooltip(
          `<b dir="ltr">${escapeHtml(event.orderNumber)}</b><br/>${escapeHtml(tStatus(event.status))}<br/>${formatRiyadhTime(event.at, locale) ?? ""}`,
        )
        .addTo(layer);
    }

    playheadRef.current = L.marker([first.lat, first.lng], {
      icon: icon(playheadHtml(), 22),
      zIndexOffset: 2000,
      interactive: false,
    }).addTo(layer);

    map.fitBounds(line.getBounds(), { padding: [40, 40], maxZoom: 16 });
  }, [leaflet, route, points, raw, locale, t, tStatus]);

  // the driver's position at the timeline's time
  useEffect(() => {
    const pos = positionAt(points, current);
    if (pos && playheadRef.current) playheadRef.current.setLatLng([pos.lat, pos.lng]);
  }, [points, current, leaflet, route]);

  function jumpTo(event: RouteEvent) {
    setPlaying(false);
    setTime(Date.parse(event.at));
    if (event.location && leaflet) leaflet.map.flyTo([event.location.lat, event.location.lng], 16, { duration: 0.6 });
  }

  const pct = (ms: number) => (endMs > startMs ? ((ms - startMs) / (endMs - startMs)) * 100 : 0);
  const events = route?.events ?? [];
  // each order once, in the order the driver first touched them
  const dayOrders = [...new Map(events.map((e) => [e.orderId, e.orderNumber]))];
  const durationText = route
    ? route.stats.durationMinutes >= 60
      ? tc("hoursMinutes", {
          hours: formatNumber(Math.floor(route.stats.durationMinutes / 60), locale),
          minutes: formatNumber(route.stats.durationMinutes % 60, locale),
        })
      : tc("minutes", { count: formatNumber(route.stats.durationMinutes, locale) })
    : "";

  return (
    <div className="space-y-4">
      {/* ── filters ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row gap-3 sm:items-end">
        <label className="flex-1 space-y-1.5">
          <span className="text-sm font-medium text-gray-700">{t("driver")}</span>
          <Select value={driverId ?? ""} onValueChange={(v) => setParam("driverId", v || null)}>
            <SelectTrigger className="w-full !h-11 bg-white">
              <SelectValue placeholder={t("chooseDriver")} />
            </SelectTrigger>
            <SelectContent>
              {drivers.map((d) => (
                <SelectItem key={d._id} value={d._id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="sm:w-56 space-y-1.5">
          <span className="text-sm font-medium text-gray-700">{t("day")}</span>
          <input
            type="date"
            value={day}
            max={today}
            onChange={(e) => setParam("date", e.target.value || null)}
            className="w-full h-11 rounded-lg border border-gray-200 px-3 text-sm bg-white"
          />
        </label>
        <button
          type="button"
          aria-pressed={raw}
          title={t("rawPointsHint")}
          onClick={() => setRaw((v) => !v)}
          className={`h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border text-sm font-medium ${
            raw ? "bg-gray-900 text-white border-gray-900" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Bug size={16} />
          {t("rawPoints")}
        </button>
      </div>

      {/* ── summary ── */}
      {route && points.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: Milestone, label: t("distance"), value: tc("km", { value: formatNumber(route.stats.distanceKm, locale, 2) }) },
            { icon: Timer, label: t("duration"), value: durationText },
            { icon: MapPin, label: t("stops"), value: formatNumber(route.stats.stops.length, locale) },
            { icon: Clock, label: t("events"), value: formatNumber(events.length, locale) },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#0C6175]/10 text-[#0C6175] flex items-center justify-center">
                <Icon size={20} />
              </span>
              <span>
                <span className="block text-xs text-gray-500">{label}</span>
                <span className="block text-lg font-bold tabular-nums">{value}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ── map ── */}
      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[480px]">
        <div ref={containerRef} dir="ltr" className="absolute inset-0 z-0" />
        {(!driverId || isLoading || isError || (route && !points.length)) && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/70">
            <div className="bg-white rounded-xl shadow px-5 py-3 text-sm text-gray-600 flex items-center gap-3">
              {!driverId ? (
                t("chooseDriverHint")
              ) : isLoading ? (
                <Loader2 className="animate-spin" />
              ) : isError ? (
                <>
                  <span className="text-red-700">{tc("loadError")}</span>
                  <button type="button" onClick={() => refetch()} className="font-semibold underline">
                    {tc("retry")}
                  </button>
                </>
              ) : (
                t("noPoints")
              )}
            </div>
          </div>
        )}
        {isFetching && !isLoading && (
          <Loader2 className="absolute top-3 end-3 z-[1000] animate-spin text-[#0C6175]" />
        )}
        {route && points.length > 0 && (
          <ul className="absolute bottom-3 start-3 z-[1000] bg-white/95 rounded-xl shadow px-3 py-2 text-xs text-gray-600 space-y-1">
            <li className="flex items-center gap-2">
              <span className="w-4 h-1 rounded" style={{ background: ROUTE_COLOR }} />
              {t("legendRoute")}
              {raw && <span className="text-gray-400">· {t("pointsCount", { count: route.pointsCount })}</span>}
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: STOP_COLOR }} />
              {t("stops")}
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: EVENT_COLORS.pickup }} />
              {t("eventPickup")}
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: EVENT_COLORS.delivery }} />
              {t("eventDelivery")}
            </li>
          </ul>
        )}
      </div>

      {/* ── the day's orders, each with its own map ── */}
      {dayOrders.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
          <h2 className="text-sm font-bold text-gray-700">{t("dayOrders")}</h2>
          <p className="text-xs text-gray-500">{t("dayOrdersHint")}</p>
          <ul className="flex flex-wrap gap-2">
            {dayOrders.map(([orderId, orderNumber]) => (
              <li key={orderId}>
                <Link
                  href={`/tracking/order/${encodeURIComponent(orderId)}`}
                  dir="ltr"
                  className="inline-flex h-9 items-center rounded-lg border border-gray-200 px-3 text-sm font-semibold text-[#0C6175] hover:bg-gray-50"
                >
                  {orderNumber}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── timeline ── */}
      {route && points.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!playing && current >= endMs) setTime(startMs);
                setPlaying((p) => !p);
              }}
              className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-[#0C6175] text-white text-sm font-semibold"
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
              {playing ? t("pause") : t("play")}
            </button>
            <div className="flex items-center gap-1.5" role="group" aria-label={t("speed")}>
              <Gauge size={16} className="text-gray-400" />
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={speed === s}
                  onClick={() => setSpeed(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    speed === s ? "bg-gray-900 text-white border-gray-900" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
            <span className="ms-auto text-lg font-bold tabular-nums text-[#0C6175]">
              {formatRiyadhTime(current, locale)}
            </span>
          </div>

          <div className="relative pt-4">
            {/* event ticks above the slider, on the same time scale */}
            {events.map((event) => (
              <button
                key={`${event.orderId}-${event.status}-${event.at}`}
                type="button"
                onClick={() => jumpTo(event)}
                title={`${event.orderNumber} · ${tStatus(event.status)} · ${formatRiyadhTime(event.at, locale)}`}
                className="absolute top-0 w-2 h-3 -translate-x-1/2 rtl:translate-x-1/2 rounded-sm"
                style={{
                  insetInlineStart: `${pct(Date.parse(event.at))}%`,
                  background: EVENT_COLORS[eventKind(event.status)],
                  opacity: event.location ? 1 : 0.5,
                }}
              />
            ))}
            <input
              type="range"
              min={startMs}
              max={endMs}
              step={1000}
              value={current}
              onChange={(e) => {
                setPlaying(false);
                setTime(Number(e.target.value));
              }}
              className="w-full accent-[#0C6175]"
              aria-label={t("title")}
            />
            <div className="flex justify-between text-xs text-gray-500 tabular-nums">
              <span>{formatRiyadhTime(startMs, locale)}</span>
              <span>{formatRiyadhTime(endMs, locale)}</span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-gray-700 mb-2">{t("eventsTitle")}</h2>
            {events.length ? (
              <ul className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                {events.map((event) => {
                  const kind = eventKind(event.status);
                  return (
                    <li key={`${event.orderId}-${event.status}-${event.at}`} className="flex items-center gap-3 py-2 text-sm">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: EVENT_COLORS[kind] }} />
                      <button
                        type="button"
                        onClick={() => jumpTo(event)}
                        className="tabular-nums text-gray-500 hover:text-[#0C6175] w-20 text-start"
                      >
                        {formatRiyadhTime(event.at, locale)}
                      </button>
                      <Link
                        href={`/orders?orderId=${encodeURIComponent(event.orderId)}`}
                        className="font-semibold text-[#0C6175] hover:underline"
                        dir="ltr"
                      >
                        {event.orderNumber}
                      </Link>
                      <span className={kind === "other" ? "text-gray-700" : "font-semibold"} style={kind === "other" ? undefined : { color: EVENT_COLORS[kind] }}>
                        {tStatus(event.status)}
                      </span>
                      {!event.location && (
                        <span className="ms-auto text-xs text-gray-400">{t("noLocationEvent")}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-gray-400">{t("noEvents")}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
