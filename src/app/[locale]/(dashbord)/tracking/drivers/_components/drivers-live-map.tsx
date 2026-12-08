"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type * as Leaflet from "leaflet";
import { AlarmClock, Loader2, MapPinOff, RefreshCw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { useDriverLocations } from "@/shared/lib/hooks/tracking/use-tracking";
import { useDeliveryClock } from "@/shared/lib/hooks/orders/use-delivery-clock";
import { DriverLocation } from "@/shared/lib/types/tracking/tracking";
import { formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { formatDuration } from "@/shared/lib/utils/format-duration";
import { driverMarkerHtml, driverTone, LATE_RING, TONE_COLORS } from "./driver-marker";
import DriverCard from "./driver-card";

type Filter = "all" | "online" | "offline" | "late";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "filterAll" },
  { key: "online", label: "filterOnline" },
  { key: "offline", label: "filterOffline" },
  { key: "late", label: "filterLate" },
];

function matches(driver: DriverLocation, filter: Filter) {
  if (filter === "online") return driver.isOnline;
  if (filter === "offline") return !driver.isOnline;
  if (filter === "late") return driver.lateOrdersCount > 0;
  return true;
}

// late first, then online, then by name
function rank(driver: DriverLocation) {
  return (driver.lateOrdersCount > 0 ? 0 : 2) + (driver.isOnline ? 0 : 1);
}

export default function DriversLiveMap() {
  const t = useTranslations("Tracking.drivers");
  const tc = useTranslations("Tracking.common");
  const locale = useLocale();
  const now = useDeliveryClock();

  const { data, isLoading, isError, refetch, isFetching } = useDriverLocations();
  const drivers = useMemo(() => data?.data ?? [], [data]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useLeafletMap(containerRef);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const fittedRef = useRef(false);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers
      .filter((d) => matches(d, filter) && (!q || d.name.toLowerCase().includes(q)))
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, locale));
  }, [drivers, filter, search, locale]);

  const selected = drivers.find((d) => d.driverId === selectedId) ?? null;

  // markers of the visible drivers that have a location; redrawn on every refresh
  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    layerRef.current ??= L.layerGroup().addTo(map);
    const layer = layerRef.current;
    layer.clearLayers();

    const located = visible.filter((d) => d.lastLocation);
    for (const driver of located) {
      const isSelected = driver.driverId === selectedId;
      const size = isSelected ? 24 : 20;
      const marker = L.marker([driver.lastLocation!.lat, driver.lastLocation!.lng], {
        icon: L.divIcon({
          html: driverMarkerHtml(driver, isSelected),
          className: "",
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        zIndexOffset: isSelected ? 1000 : driver.lateOrdersCount > 0 ? 500 : 0,
        title: driver.name,
      });
      marker.bindTooltip(escapeHtml(driver.name), { direction: "top", offset: [0, -12] });
      marker.on("click", () => setSelectedId(driver.driverId));
      layer.addLayer(marker);
    }

    // fit everyone in view the first time there is something to show
    if (!fittedRef.current && located.length) {
      fittedRef.current = true;
      const bounds = L.latLngBounds(located.map((d) => [d.lastLocation!.lat, d.lastLocation!.lng]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    }
  }, [leaflet, visible, selectedId]);

  function focus(driver: DriverLocation) {
    setSelectedId(driver.driverId);
    if (leaflet && driver.lastLocation) {
      leaflet.map.flyTo([driver.lastLocation.lat, driver.lastLocation.lng], 16, { duration: 0.8 });
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr] lg:h-[calc(100vh-170px)] min-h-[560px]">
      {/* ── list ── */}
      <aside className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col min-h-0 max-h-[420px] lg:max-h-none">
        <div className="p-3 space-y-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("search")}
              className="h-10 ps-9 bg-white"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group">
            {FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  filter === key
                    ? key === "late"
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-[#0C6175] border-[#0C6175] text-white"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500">{t("count", { count: visible.length })}</p>
        </div>

        <ul className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {isLoading && (
            <li className="p-6 flex justify-center text-gray-400">
              <Loader2 className="animate-spin" />
            </li>
          )}
          {!isLoading && !visible.length && (
            <li className="p-6 text-center text-sm text-gray-400">{t("empty")}</li>
          )}
          {visible.map((driver) => {
            const tone = driverTone(driver);
            const updatedAt = driver.lastLocation?.recordedAt;
            return (
              <li key={driver.driverId}>
                <button
                  type="button"
                  onClick={() => focus(driver)}
                  className={`w-full text-start px-3 py-2.5 flex items-center gap-3 transition-colors ${
                    driver.driverId === selectedId ? "bg-[#0C6175]/10" : "hover:bg-gray-50"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 box-content"
                    style={{
                      background: TONE_COLORS[tone],
                      border: `2px solid ${driver.lateOrdersCount > 0 ? LATE_RING : "#fff"}`,
                      boxShadow: "0 0 0 1px #e5e7eb",
                    }}
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold truncate text-[#000709]">{driver.name}</span>
                    <span className="block text-xs text-gray-500">
                      {!driver.lastLocation ? (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <MapPinOff size={12} />
                          {t("noLocation")}
                        </span>
                      ) : updatedAt && now !== null ? (
                        tc("ago", { time: formatDuration(now - Date.parse(updatedAt), locale) })
                      ) : null}
                    </span>
                  </span>
                  {driver.lateOrdersCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-bold shrink-0">
                      <AlarmClock size={11} />
                      {driver.lateOrdersCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* ── map ── */}
      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden min-h-[480px]">
        <div ref={containerRef} dir="ltr" className="absolute inset-0 z-0" />

        {/* refresh state + legend, at the bottom so the zoom buttons stay free */}
        <div className="absolute bottom-6 end-3 z-[1000] flex flex-col-reverse items-end gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 bg-white/95 rounded-xl shadow px-3 py-1.5 text-xs text-gray-600">
            {data?.serverTime && (
              <span className="tabular-nums">
                {t("updatedAt", { time: formatRiyadhTime(data.serverTime, locale) ?? "" })}
              </span>
            )}
            <button
              type="button"
              onClick={() => refetch()}
              aria-label={tc("retry")}
              className="p-1 rounded-md hover:bg-gray-100"
            >
              <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            </button>
          </div>
          <ul className="pointer-events-auto bg-white/95 rounded-xl shadow px-3 py-2 text-xs text-gray-600 space-y-1">
            {(["online", "stale", "offline"] as const).map((tone) => (
              <li key={tone} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full border-2 border-white shadow" style={{ background: TONE_COLORS[tone] }} />
                {t(tone === "online" ? "legendOnline" : tone === "stale" ? "legendStale" : "legendOffline")}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-white" style={{ border: `3px solid ${LATE_RING}` }} />
              {t("legendLate")}
            </li>
          </ul>
        </div>

        {isError && (
          <div className="absolute inset-x-0 bottom-4 z-[1000] flex justify-center">
            <div className="bg-white rounded-xl shadow px-4 py-2 text-sm text-red-700 flex items-center gap-3">
              {tc("loadError")}
              <button type="button" onClick={() => refetch()} className="font-semibold underline">
                {tc("retry")}
              </button>
            </div>
          </div>
        )}

        {selected && (
          <div className="absolute top-3 start-3 z-[1000]">
            <DriverCard driver={selected} onClose={() => setSelectedId(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
