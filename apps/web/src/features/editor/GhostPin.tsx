import { Move, Plus } from "lucide-react";
import { type Map as MapLibreMap, type MapMouseEvent, Marker } from "maplibre-gl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Props = { map: MapLibreMap; mode: "add" | "move" };

export function GhostPin({ map, mode }: Props) {
  const [element] = useState(() => {
    const div = document.createElement("div");
    div.style.pointerEvents = "none";
    return div;
  });
  const [marker] = useState(() => new Marker({ element, anchor: "bottom" }));

  useEffect(() => {
    let shown = false;
    const hide = () => {
      if (shown) marker.remove();
      shown = false;
    };
    const move = (e: MapMouseEvent) => {
      const target = e.originalEvent.target;
      if (target instanceof Element && target.closest(".maplibregl-marker")) return hide();
      marker.setLngLat(e.lngLat);
      if (!shown) marker.addTo(map);
      shown = true;
    };
    map.on("mousemove", move);
    map.on("mouseout", hide);
    return () => {
      map.off("mousemove", move);
      map.off("mouseout", hide);
      marker.remove();
    };
  }, [map, marker]);

  const Icon = mode === "add" ? Plus : Move;
  return createPortal(
    <span aria-hidden className="relative block opacity-70">
      <svg aria-hidden viewBox="0 0 42 52" className="h-[52px] w-[42px]">
        <path
          d="M21 1.5C10.2 1.5 1.5 10 1.5 20.6c0 13.4 16.3 27.3 18.4 29a1.7 1.7 0 0 0 2.2 0c2.1-1.7 18.4-15.6 18.4-29C40.5 10 31.8 1.5 21 1.5Z"
          className="fill-ink-900/70"
          stroke="white"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      </svg>
      <Icon size={20} strokeWidth={2.4} className="absolute left-[11px] top-[11px] text-pink-300" />
    </span>,
    element,
  );
}
