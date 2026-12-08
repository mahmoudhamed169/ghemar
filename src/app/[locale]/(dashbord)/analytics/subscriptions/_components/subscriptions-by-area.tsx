"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type * as Leaflet from "leaflet";
import { Info, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import SaudiRiyalIcon from "@/shared/components/saudi-riyal-icon";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { useSubscriptionsByArea } from "@/shared/lib/hooks/analytics/use-analytics";
import { AreaSubscriptions } from "@/shared/lib/types/analytics/analytics";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { CHOROPLETH_COLORS, choroplethColor, lastDaysRange } from "@/shared/lib/utils/tracking-math";
import { CitySelect, LoadError, PeriodDays, PeriodPresets } from "../../_components/analytics-filters";

function hasPolygon(area: AreaSubscriptions) {
  return !!area.areaCode && (area.polygon?.coordinates?.[0]?.length ?? 0) >= 3;
}

export default function SubscriptionsByArea() {
  const t = useTranslations("Analytics.subscriptions");
  const tc = useTranslations("Analytics.common");
  const locale = useLocale();

  const [days, setDays] = useState<PeriodDays>(30);
  // fixed when the period is picked, so the query key doesn't move with the clock
  const [range, setRange] = useState(() => lastDaysRange(30));
  const [cityId, setCityId] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useSubscriptionsByArea({
    ...range,
    ...(cityId && { cityId }),
  });
  const result = data?.data;
  const total = result?.totalSubscriptions ?? 0;

  const areaLabel = (area: AreaSubscriptions) =>
    !area.areaCode
      ? t("unknownArea")
      : (locale === "ar" ? area.areaNameAr || area.areaName : area.areaName || area.areaNameAr) ?? area.areaCode;

  const rows = useMemo(
    () => [...(result?.areas ?? [])].sort((a, b) => b.subscriptions - a.subscriptions),
    [result],
  );
  const max = Math.max(0, ...rows.filter(hasPolygon).map((a) => a.subscriptions));

  // ── choropleth ──
  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useLeafletMap(containerRef);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);

  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    layerRef.current ??= L.layerGroup().addTo(map);
    const layer = layerRef.current;
    layer.clearLayers();

    const shapes: Leaflet.GeoJSON[] = [];
    for (const area of rows) {
      if (!hasPolygon(area)) continue;
      const shape = L.geoJSON(area.polygon as GeoJSON.Polygon, {
        style: {
          color: "#0C6175",
          weight: 1.5,
          fillColor: choroplethColor(area.subscriptions, max),
          fillOpacity: 0.75,
        },
      });
      shape.bindTooltip(
        // no box: the area's colour must stay visible under its label
        `<div style="text-align:center;line-height:1.25;font-weight:700;color:#0b2530;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 2px #fff;">${escapeHtml(areaLabel(area))}<br/>${formatNumber(area.subscriptions, locale)}</div>`,
        { permanent: true, direction: "center", className: "bg-transparent! border-0! shadow-none! p-0!" },
      );
      shape.addTo(layer);
      shapes.push(shape);
    }
    if (shapes.length) {
      const bounds = L.featureGroup(shapes).getBounds();
      map.fitBounds(bounds, { padding: [24, 24] });
    }
    // areaLabel only depends on locale and t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaflet, rows, max, locale]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
        <PeriodPresets
          value={days}
          onChange={(d) => {
            setDays(d);
            setRange(lastDaysRange(d));
          }}
        />
        <CitySelect value={cityId} onChange={setCityId} />
        <div className="sm:ms-auto text-sm text-end space-y-0.5">
          <p className="font-bold text-lg tabular-nums">{t("total", { count: formatNumber(total, locale) })}</p>
          {result && (
            <p className="text-xs text-gray-500">
              {tc("range", {
                from: formatRiyadhDate(result.from, locale) ?? "",
                to: formatRiyadhDate(result.to, locale) ?? "",
              })}
            </p>
          )}
        </div>
      </div>

      {isError && <LoadError onRetry={() => refetch()} />}

      <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[460px]">
        <div ref={containerRef} dir="ltr" className="absolute inset-0 z-0" />
        {(isLoading || isFetching) && (
          <Loader2 className="absolute top-3 end-3 z-[1000] animate-spin text-[#0C6175]" />
        )}
        <div className="absolute bottom-3 start-3 z-[1000] bg-white/95 rounded-xl shadow px-3 py-2 text-xs text-gray-600">
          <div className="flex" dir="ltr">
            {CHOROPLETH_COLORS.map((c) => (
              <span key={c} className="w-6 h-3" style={{ background: c }} />
            ))}
          </div>
          <div className="flex justify-between mt-1" dir="ltr">
            <span>{t("legendLess")}</span>
            <span>{t("legendMore")}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start font-semibold text-[#6A7282]">{t("area")}</TableHead>
                <TableHead className="text-center font-semibold text-[#6A7282]">{t("subscriptions")}</TableHead>
                <TableHead className="text-center font-semibold text-[#6A7282]">{t("uniqueClients")}</TableHead>
                <TableHead className="text-center font-semibold text-[#6A7282]">{t("amount")}</TableHead>
                <TableHead className="text-center font-semibold text-[#6A7282]">{t("share")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!rows.length && !isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-gray-400 py-10">
                    {t("empty")}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((area) => {
                const share = total ? (area.subscriptions / total) * 100 : 0;
                return (
                  <TableRow key={area.areaCode ?? "unknown"}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm border border-gray-200"
                          style={{
                            background: hasPolygon(area) ? choroplethColor(area.subscriptions, max) : "transparent",
                          }}
                        />
                        {areaLabel(area)}
                        {area.cityName && <span className="text-xs text-gray-400">· {area.cityName}</span>}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-bold tabular-nums">
                      {formatNumber(area.subscriptions, locale)}
                    </TableCell>
                    <TableCell className="text-center tabular-nums">{formatNumber(area.uniqueClients, locale)}</TableCell>
                    <TableCell className="text-center tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        {formatNumber(area.amount, locale, 2)}
                        <SaudiRiyalIcon size={13} />
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-20 h-2 rounded-full bg-gray-100 overflow-hidden" dir="ltr">
                          <div className="h-full bg-[#0C6175]" style={{ width: `${share}%` }} />
                        </div>
                        <span className="tabular-nums text-sm w-12">{formatNumber(share, locale, 1)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-gray-400 inline-flex items-center gap-1">
          <Info size={12} />
          {t("note")}
        </p>
      </div>
    </div>
  );
}
