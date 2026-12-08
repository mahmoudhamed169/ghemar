"use client";

import { useEffect, useState, type RefObject } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

export type LeafletLib = typeof Leaflet;

export interface LeafletMapState {
  L: LeafletLib;
  map: Leaflet.Map;
}

/** Leaflet puts tooltip / popup strings in as HTML: escape anything from the server */
export function escapeHtml(text: string | null | undefined) {
  return String(text ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

/** Riyadh — where the map opens before there is anything to fit */
export const DEFAULT_CENTER: [number, number] = [24.7136, 46.6753];

// Leaflet touches `window` when it loads, so it is imported in the browser only.
// The plugin (marker clustering) extends the global L, which must exist first.
async function loadLeaflet(): Promise<LeafletLib> {
  const mod = await import("leaflet");
  const L = ((mod as unknown as { default?: LeafletLib }).default ?? mod) as LeafletLib;
  (window as unknown as { L: LeafletLib }).L = L;
  await import("leaflet.markercluster");
  return L;
}

/**
 * A Leaflet map in `containerRef`, with the same street tiles as the zones
 * screens. Returns null until Leaflet has loaded; layers are added by the
 * caller in its own effects once the map is there.
 */
export function useLeafletMap(
  containerRef: RefObject<HTMLDivElement | null>,
  options: { center?: [number, number]; zoom?: number } = {},
) {
  const [state, setState] = useState<LeafletMapState | null>(null);
  const { center = DEFAULT_CENTER, zoom = 11 } = options;

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;

    loadLeaflet().then((L) => {
      if (cancelled || !containerRef.current) return;
      map = L.map(containerRef.current, { zoomControl: true }).setView(center, zoom);
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        { attribution: "© Esri", maxZoom: 19 },
      ).addTo(map);
      setState({ L, map });
    });

    return () => {
      cancelled = true;
      map?.remove();
      setState(null);
    };
    // the map is created once; later centre/zoom changes are the caller's job
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return state;
}
