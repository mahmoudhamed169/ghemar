"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type * as Leaflet from "leaflet";
import { ExternalLink, Info, Loader2, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/i18n/navigation";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { useClientLocations } from "@/shared/lib/hooks/analytics/use-analytics";
import { useCities } from "@/shared/lib/hooks/cities/use-cities";
import { ClientLocationPoint } from "@/shared/lib/types/analytics/analytics";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { AreaSelect, CitySelect, LoadError } from "../../_components/analytics-filters";

const SUBSCRIBED = "#16A34A";
const NOT_SUBSCRIBED = "#9CA3AF";

function dotHtml(color: string) {
  return `<div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #fff;
    box-shadow:0 1px 3px rgba(0,0,0,.4);box-sizing:border-box;"></div>`;
}

export default function ClientsMap() {
  const t = useTranslations("Analytics.clientsMap");
  const locale = useLocale();
  const [cityId, setCityId] = useState("");
  const [areaCode, setAreaCode] = useState("");
  const [subscribedOnly, setSubscribedOnly] = useState(false);
  const [selected, setSelected] = useState<ClientLocationPoint | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useClientLocations({
    cityId: cityId || undefined,
    areaCode: areaCode || undefined,
    subscribedOnly,
  });
  const points = useMemo(() => data?.data.points ?? [], [data]);

  const { data: cities } = useCities();
  const areaName = useMemo(() => {
    const names = new Map<string, string>();
    for (const city of cities?.data ?? [])
      for (const area of city.areas ?? [])
        names.set(area.code, locale === "ar" ? area.nameAr || area.name : area.name);
    return (code: string | null) => (code ? (names.get(code) ?? code) : null);
  }, [cities, locale]);

  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useLeafletMap(containerRef);
  const clusterRef = useRef<Leaflet.MarkerClusterGroup | null>(null);

  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    clusterRef.current ??= L.markerClusterGroup({ chunkedLoading: true, showCoverageOnHover: false, maxClusterRadius: 50 }).addTo(map);
    const cluster = clusterRef.current;
    cluster.clearLayers();

    const icons = {
      on: L.divIcon({ html: dotHtml(SUBSCRIBED), className: "", iconSize: [14, 14], iconAnchor: [7, 7] }),
      off: L.divIcon({ html: dotHtml(NOT_SUBSCRIBED), className: "", iconSize: [14, 14], iconAnchor: [7, 7] }),
    };
    const markers = points.map((p) => {
      const marker = L.marker([p.lat, p.lng], { icon: p.subscriptionsCount > 0 ? icons.on : icons.off });
      marker.bindTooltip(escapeHtml(p.name), { direction: "top", offset: [0, -8] });
      marker.on("click", () => setSelected(p));
      return marker;
    });
    cluster.addLayers(markers);

    if (markers.length) map.fitBounds(cluster.getBounds(), { padding: [32, 32], maxZoom: 15 });
  }, [leaflet, points]);

  const dateOrNone = (value: string | null) =>
    value ? formatRiyadhDate(value, locale) : t("none");

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
        <CitySelect
          value={cityId}
          onChange={(id) => {
            setCityId(id);
            setAreaCode("");
          }}
        />
        <AreaSelect cityId={cityId} value={areaCode} onChange={setAreaCode} />
        <label className="h-11 inline-flex items-center gap-2 px-3 rounded-lg border border-gray-200 bg-white text-sm font-medium cursor-pointer">
          <Checkbox checked={subscribedOnly} onCheckedChange={(v) => setSubscribedOnly(v === true)} />
          {t("subscribedOnly")}
        </label>
        <div className="sm:ms-auto text-sm space-y-0.5">
          <p className="font-bold text-[#000709] tabular-nums">
            {t("count", { count: formatNumber(data?.data.count ?? 0, locale) })}
          </p>
          {data?.data.truncated && <p className="text-amber-700 font-medium">{t("truncated")}</p>}
          <p className="text-xs text-gray-400 inline-flex items-center gap-1">
            <Info size={12} />
            {t("noCoordinatesNote")}
          </p>
        </div>
      </div>

      {isError && <LoadError onRetry={() => refetch()} />}

      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[calc(100vh-280px)] min-h-[480px]">
        <div ref={containerRef} dir="ltr" className="absolute inset-0 z-0" />
        {(isLoading || isFetching) && (
          <Loader2 className="absolute top-3 end-3 z-[1000] animate-spin text-[#0C6175]" />
        )}
        <ul className="absolute bottom-3 start-3 z-[1000] bg-white/95 rounded-xl shadow px-3 py-2 text-xs text-gray-600 space-y-1">
          <li className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ background: SUBSCRIBED }} />
            {t("legendSubscribed")}
          </li>
          <li className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ background: NOT_SUBSCRIBED }} />
            {t("legendNotSubscribed")}
          </li>
        </ul>

        {selected && (
          <div className="absolute top-3 start-3 z-[1000] w-[290px] max-w-[calc(100%-1.5rem)] bg-white rounded-2xl shadow-xl border border-gray-100 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold truncate">{selected.name}</p>
                {selected.clientCode && (
                  <p className="text-xs text-gray-500">
                    {t("code")}: <span dir="ltr">{selected.clientCode}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t("close")}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
              <dt className="text-gray-500">{t("phone")}</dt>
              <dd dir="ltr" className="text-end">
                <a href={`tel:${selected.phone}`} className="text-[#0C6175] hover:underline">
                  {selected.phone}
                </a>
              </dd>
              <dt className="text-gray-500">{t("area")}</dt>
              <dd className="text-end">{areaName(selected.areaCode) ?? t("none")}</dd>
              <dt className="text-gray-500">{t("bags")}</dt>
              <dd className="text-end tabular-nums">{formatNumber(selected.availableBags, locale)}</dd>
              <dt className="text-gray-500">{t("subscriptions")}</dt>
              <dd className="text-end tabular-nums">
                <span
                  className={`inline-block px-2 rounded-full text-xs font-bold ${
                    selected.subscriptionsCount > 0 ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {formatNumber(selected.subscriptionsCount, locale)}
                </span>
              </dd>
              <dt className="text-gray-500">{t("lastSubscription")}</dt>
              <dd className="text-end">{dateOrNone(selected.lastSubscriptionAt)}</dd>
              <dt className="text-gray-500">{t("lastOrder")}</dt>
              <dd className="text-end">{dateOrNone(selected.lastOrderAt)}</dd>
            </dl>
            <Link
              href={`/customers/${encodeURIComponent(selected.clientId)}/orders`}
              className="h-10 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0C6175] text-white text-sm font-semibold hover:bg-[#0a5163]"
            >
              <ExternalLink size={15} />
              {t("openClient")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
