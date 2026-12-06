import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useGeolocation } from "./useGeolocation.ts";

type Watch = { ok: PositionCallback; fail: PositionErrorCallback };

function fakeGeolocation() {
  const watches: Watch[] = [];
  const geolocation = {
    watchPosition: vi.fn((ok: PositionCallback, fail: PositionErrorCallback) => {
      watches.push({ ok, fail });
      return watches.length;
    }),
    clearWatch: vi.fn(),
    getCurrentPosition: vi.fn(),
  };
  Object.defineProperty(navigator, "geolocation", { value: geolocation, configurable: true });
  return { watches, geolocation };
}

const fix = (lng: number, lat: number) =>
  ({ coords: { longitude: lng, latitude: lat, accuracy: 12 } }) as GeolocationPosition;

const failure = (code: 1 | 2 | 3) =>
  ({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }) as GeolocationPositionError;

afterEach(() => {
  Reflect.deleteProperty(navigator, "geolocation");
});

describe("useGeolocation", () => {
  test("asks the browser nothing until a request", () => {
    const { geolocation } = fakeGeolocation();
    const { result } = renderHook(() => useGeolocation());
    expect(result.current.geo.status).toBe("idle");
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
  });

  test("hands the next fix to the caller once", () => {
    const { watches } = fakeGeolocation();
    const onFix = vi.fn();
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.requestLocation({ onFix }));
    act(() => watches[0]?.ok(fix(13.4, 52.5)));
    act(() => watches[0]?.ok(fix(13.5, 52.6)));
    expect(onFix).toHaveBeenCalledOnce();
    expect(onFix).toHaveBeenCalledWith({ lng: 13.4, lat: 52.5 });
    expect(result.current.geo).toMatchObject({ status: "ok", position: { lng: 13.5, lat: 52.6 } });
  });

  test("keeps the last fix through a timeout", () => {
    const { watches } = fakeGeolocation();
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.requestLocation());
    act(() => watches[0]?.ok(fix(13.4, 52.5)));
    act(() => watches[0]?.fail(failure(3)));
    expect(result.current.geo).toMatchObject({ status: "ok", position: { lng: 13.4, lat: 52.5 } });
  });

  test("reports a refusal, then asks again on the next request", () => {
    const { watches, geolocation } = fakeGeolocation();
    const onProblem = vi.fn();
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.requestLocation({ onProblem }));
    act(() => watches[0]?.fail(failure(1)));
    expect(result.current.geo.status).toBe("denied");
    expect(onProblem).toHaveBeenCalledWith("denied");

    act(() => result.current.requestLocation());
    expect(geolocation.clearWatch).toHaveBeenCalledWith(1);
    expect(watches).toHaveLength(2);
    act(() => watches[1]?.ok(fix(13.4, 52.5)));
    expect(result.current.geo.status).toBe("ok");
  });
});
