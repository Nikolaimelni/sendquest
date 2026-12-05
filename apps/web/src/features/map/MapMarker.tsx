import type { LngLat } from "@sendquest/shared/geo";
import { type Map as MapLibreMap, Marker, type PositionAnchor } from "maplibre-gl";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  map: MapLibreMap;
  at: LngLat;
  anchor?: PositionAnchor;
  offset?: [number, number];
  zIndex?: number;
  children: ReactNode;
};

export function MapMarker({
  map,
  at,
  anchor = "bottom",
  offset = [0, 0],
  zIndex = 1,
  children,
}: Props) {
  const [element] = useState(() => document.createElement("div"));
  // MapLibre positions on addTo, so the marker needs coordinates before the first effect.
  const [marker] = useState(() =>
    new Marker({ element, anchor, offset }).setLngLat([at.lng, at.lat]),
  );

  useEffect(() => {
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, marker]);

  const [dx, dy] = offset;
  useEffect(() => {
    marker.setLngLat([at.lng, at.lat]);
    marker.setOffset([dx, dy]);
    element.style.zIndex = String(zIndex);
  }, [marker, element, at.lng, at.lat, dx, dy, zIndex]);

  return createPortal(children, element);
}
