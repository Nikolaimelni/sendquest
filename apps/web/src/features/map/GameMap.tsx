import type { LngLat } from "@sendquest/shared/geo";
import {
  AttributionControl,
  type LngLatBoundsLike,
  Map as MapLibreMap,
  type MapMouseEvent,
  setWorkerUrl,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef } from "react";
import { DESKTOP } from "../hud/useMediaQuery.ts";
import { mapStyle } from "./map-style.ts";

// Vite's dependency pre-bundling moves MapLibre away from its worker, so point at it directly.
setWorkerUrl(workerUrl);

const PLACES_CREDIT =
  '<a href="https://stadiamaps.com/attribution/" target="_blank" rel="noreferrer">Places © Stadia Maps</a>';

const removedMaps = new WeakSet<MapLibreMap>();

/** Overlay cleanups run after the map may already be gone when the whole screen unmounts. */
export const isMapRemoved = (map: MapLibreMap) => removedMaps.has(map);

export type InitialView = { center: LngLat; zoom: number } | { bounds: LngLatBoundsLike };

export const WORLD_VIEW = { center: { lng: 10, lat: 25 }, zoom: 1.5 } satisfies InitialView;

export function viewOf(points: readonly LngLat[], fallback: InitialView): InitialView {
  const [first] = points;
  if (!first) return fallback;
  if (points.length === 1) return { center: first, zoom: 15 };
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return {
    bounds: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
  };
}

type Props = {
  initialView: InitialView;
  panelWidth?: number;
  phoneSheet?: number;
  onReady?: (map: MapLibreMap) => void;
  onMapClick?: (lngLat: LngLat) => void;
};

export function GameMap({ initialView, panelWidth, phoneSheet, onReady, onMapClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const clickRef = useRef(onMapClick);

  useEffect(() => {
    clickRef.current = onMapClick;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the first view, panel width and onReady are mount-only by design
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = new MapLibreMap({
      container,
      style: mapStyle,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      maxZoom: 18.5,
      ...("center" in initialView
        ? { center: [initialView.center.lng, initialView.center.lat], zoom: initialView.zoom }
        : {}),
    });
    map.touchZoomRotate.disableRotation();
    const narrow = !window.matchMedia(DESKTOP).matches;
    // Padding goes in before the first fit, or the frame is worked out for the full width.
    if (panelWidth && !narrow) map.setPadding({ left: panelWidth });
    const underSheet = phoneSheet && narrow;
    if (underSheet) map.setPadding({ bottom: container.clientHeight * phoneSheet });
    if ("bounds" in initialView) {
      map.fitBounds(initialView.bounds, {
        padding: underSheet ? 40 : 120,
        maxZoom: 15.5,
        animate: false,
      });
    }
    map.addControl(
      new AttributionControl({ compact: narrow, customAttribution: PLACES_CREDIT }),
      "bottom-left",
    );
    map.on("click", (e: MapMouseEvent) => {
      // Marker clicks reach the map too, and picking a pin must not move the selected quest.
      const target = e.originalEvent.target;
      if (target instanceof Element && target.closest(".maplibregl-marker")) return;
      clickRef.current?.({ lng: e.lngLat.lng, lat: e.lngLat.lat });
    });
    // Compact attribution opens expanded once the sources report in; fold it to the "i" right away
    // instead of waiting for every tile, which on a slow phone leaves it over the page for seconds.
    const foldAttribution = () => {
      const shown = container.querySelector(".maplibregl-compact-show");
      if (!shown) return;
      shown.classList.remove("maplibregl-compact-show");
      map.off("styledata", foldAttribution);
      map.off("sourcedata", foldAttribution);
    };
    map.on("styledata", foldAttribution);
    map.on("sourcedata", foldAttribution);
    map.once("load", () => onReady?.(map));
    map.once("remove", () => removedMaps.add(map));
    return () => map.remove();
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}
