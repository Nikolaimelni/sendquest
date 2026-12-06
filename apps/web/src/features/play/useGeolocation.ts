import type { LngLat } from "@sendquest/shared/geo";
import { useEffect, useRef, useState } from "react";

export type GeoProblem = "denied" | "unavailable";

export type GeoState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ok"; position: LngLat; accuracy: number }
  | { status: GeoProblem };

type Request = {
  onFix?: (position: LngLat) => void;
  onProblem?: (problem: GeoProblem) => void;
};

export function useGeolocation() {
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });
  // Bumped to (re)start the watcher, so permission granted after a refusal needs no reload.
  const [attempt, setAttempt] = useState(0);
  const pending = useRef<Request | null>(null);

  useEffect(() => {
    if (attempt === 0) return;
    const fail = (problem: GeoProblem) => {
      pending.current?.onProblem?.(problem);
      pending.current = null;
    };
    if (!("geolocation" in navigator)) {
      setGeo({ status: "unavailable" });
      fail("unavailable");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const position = { lng: coords.longitude, lat: coords.latitude };
        setGeo({ status: "ok", position, accuracy: coords.accuracy });
        pending.current?.onFix?.(position);
        pending.current = null;
      },
      (err) => {
        const problem = err.code === err.PERMISSION_DENIED ? "denied" : "unavailable";
        // A timeout indoors keeps the last fix: the watcher usually recovers.
        setGeo((current) =>
          problem === "unavailable" && current.status === "ok" ? current : { status: problem },
        );
        fail(problem);
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [attempt]);

  const requestLocation = (request: Request = {}) => {
    if (geo.status === "ok") {
      request.onFix?.(geo.position);
      return;
    }
    pending.current = request;
    if (geo.status === "locating") return;
    setGeo({ status: "locating" });
    setAttempt((n) => n + 1);
  };

  return { geo, requestLocation };
}
