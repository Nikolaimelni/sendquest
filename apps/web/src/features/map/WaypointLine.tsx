import type { LngLat } from "@sendquest/shared/geo";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect } from "react";
import { isMapRemoved } from "./GameMap.tsx";

const SOURCE = "waypoint";

type Props = { map: MapLibreMap; from: LngLat; to: LngLat };

type LineData = Parameters<GeoJSONSource["setData"]>[0];

const lineData = (from: LngLat, to: LngLat): LineData => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "LineString",
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ],
  },
});

export function WaypointLine({ map, from, to }: Props) {
  const { lng: fromLng, lat: fromLat } = from;
  const { lng: toLng, lat: toLat } = to;

  useEffect(() => {
    map.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({
      id: "waypoint-glow",
      type: "line",
      source: SOURCE,
      paint: { "line-color": "#161b33", "line-width": 9, "line-opacity": 0.35 },
    });
    map.addLayer({
      id: "waypoint",
      type: "line",
      source: SOURCE,
      layout: { "line-cap": "round" },
      paint: { "line-color": "#ef7fb0", "line-width": 5, "line-dasharray": [1, 1.6] },
    });
    return () => {
      if (isMapRemoved(map)) return;
      map.removeLayer("waypoint");
      map.removeLayer("waypoint-glow");
      map.removeSource(SOURCE);
    };
  }, [map]);

  useEffect(() => {
    map
      .getSource<GeoJSONSource>(SOURCE)
      ?.setData(lineData({ lng: fromLng, lat: fromLat }, { lng: toLng, lat: toLat }));
  }, [map, fromLng, fromLat, toLng, toLat]);

  return null;
}
