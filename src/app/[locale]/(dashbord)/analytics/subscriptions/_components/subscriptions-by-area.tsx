"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type * as Leaflet from "leaflet";
import { Info, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import SaudiRiyalIcon from "@/shared/components/saudi-riyal-icon";
import { escapeHtml, useLeafletMap } from "@/shared/components/map/use-leaflet-map";
import { useSubscriptionsByArea } from "@/shared/lib/hooks/analytics/use-analytics";
import { AreaSubscriptions, SubscriptionsGroupBy } from "@/shared/lib/types/analytics/analytics";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { CHOROPLETH_COLORS, choroplethColor, circleRadius, lastDaysRange } from "@/shared/lib/utils/tracking-math";
import { CitySelect, Field, LoadError, PeriodDays, PeriodPresets } from "../../_components/analytics-filters";

const GROUP_BY_OPTIONS: SubscriptionsGroupBy[] = ["district", "zone"];

function hasPolygon(area: AreaSubscriptions) {
  return !!area.areaCode && (area.polygon?.coordinates?.[0]?.length ?? 0) >= 3;
}

function hasCenter(area: AreaSubscriptions): area is AreaSubscriptions & { center: { lat: number; lng: number } } {
  return Number.isFinite(area.center?.lat) && Number.isFinite(area.center?.lng);
}

function isOnMap(area: AreaSubscriptions) {
  return hasCenter(area) || hasPolygon(area);
}

export default function SubscriptionsByArea() {
  const t = useTranslations("Analytics.subscriptions");
  const tc = useTranslations("Analytics.common");
  const locale = useLocale();

  const [days, setDays] = useState<PeriodDays>(30);
  // fixed when the period is picked, so the query key doesn't move with the clock
  const [range, setRange] = useState(() => lastDaysRange(30));
  const [cityId, setCityId] = useState("");
  const [groupBy, setGroupBy] = useState<SubscriptionsGroupBy>("district");

  const { data, isLoading, isFetching, isError, refetch } = useSubscriptionsByArea({
    ...range,
    ...(cityId && { cityId }),
    groupBy,
  });
  const result = data?.data;
  const total = result?.totalSubscriptions ?? 0;
  // what the shown data is grouped by: the last response, while the next one loads
  const mode: SubscriptionsGroupBy = result ? (result.groupBy ?? "zone") : groupBy;

  const areaLabel = (area: AreaSubscriptions) =>
    !area.areaCode
      ? t("unknownArea")
      : (locale === "ar" ? area.areaNameAr || area.areaName : area.areaName || area.areaNameAr) ?? area.areaCode;

  /** the other spellings clients wrote for this district, for the name's tooltip */
  const otherSpellings = (area: AreaSubscriptions) => {
    const label = areaLabel(area);
    return (area.spellings ?? []).filter((s) => s && s !== label);
  };

  const rows = useMemo(
    () => [...(result?.areas ?? [])].sort((a, b) => b.subscriptions - a.subscriptions),
    [result],
  );
  const max = Math.max(0, ...rows.filter(isOnMap).map((a) => a.subscriptions));
  const noLocations = mode === "district" && !!result && !isLoading && !rows.some(hasCenter);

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

    const shapes: Leaflet.Layer[] = [];
    for (const area of rows) {
      // district mode: a circle at the district's center. rows are biggest first, so small circles end up on top
      if (hasCenter(area)) {
        const circle = L.circleMarker([area.center.lat, area.center.lng], {
          radius: circleRadius(area.subscriptions, max),
          color: "#0C6175",
          weight: 1.5,
          fillColor: choroplethColor(area.subscriptions, max),
          fillOpacity: 0.8,
        });
        circle.bindTooltip(
          `<div style="line-height:1.5;text-align:start" dir="${locale === "ar" ? "rtl" : "ltr"}">` +
            `<b>${escapeHtml(areaLabel(area))}</b><br/>` +
            `${escapeHtml(t("subscriptions"))}: <b>${formatNumber(area.subscriptions, locale)}</b><br/>` +
            `${escapeHtml(t("uniqueClients"))}: <b>${formatNumber(area.uniqueClients, locale)}</b><br/>` +
            `${escapeHtml(t("amount"))}: <b>${formatNumber(area.amount, locale, 2)}</b> ${escapeHtml(t("currency"))}` +
            `</div>`,
          { direction: "top", offset: [0, -4] },
        );
        circle.addTo(layer);
        shapes.push(circle);
        continue;
      }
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
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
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
        <Field label={t("groupBy")}>
          <div className="flex gap-1.5" role="group" aria-label={t("groupBy")}>
            {GROUP_BY_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={groupBy === option}
                onClick={() => setGroupBy(option)}
                className={`h-11 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                  groupBy === option
                    ? "bg-[#0C6175] border-[#0C6175] text-white"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {t(option === "district" ? "byDistrict" : "byZone")}
              </button>
            ))}
          </div>
        </Field>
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
        {noLocations && (
          <div className="absolute inset-0 z-[999] flex items-center justify-center bg-white/85">
            <p className="text-gray-500 font-medium inline-flex items-center gap-2">
              <Info size={16} />
              {t("noDistrictLocations")}
            </p>
          </div>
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
                <TableHead className="text-start font-semibold text-[#6A7282]">{t(mode === "district" ? "district" : "area")}</TableHead>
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
                const spellings = otherSpellings(area);
                return (
                  <TableRow key={area.areaCode ?? "unknown"}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm border border-gray-200"
                          style={{
                            background: isOnMap(area) ? choroplethColor(area.subscriptions, max) : "transparent",
                          }}
                        />
                        {spellings.length ? (
                          <span
                            className="underline decoration-dotted decoration-gray-400 underline-offset-4 cursor-help"
                            title={t("spellings", { list: spellings.join(locale === "ar" ? "، " : ", ") })}
                          >
                            {areaLabel(area)}
                          </span>
                        ) : (
                          areaLabel(area)
                        )}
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
