import { afterEach, describe, expect, test, vi } from "vitest";
import { placeNameAt, resolvePlace, searchPlaces } from "./places.ts";

const near = { lng: -9.42, lat: 38.7 };

function serve(routes: Record<string, () => Response>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      calls.push(input);
      const hit = Object.entries(routes).find(([prefix]) => input.startsWith(prefix));
      if (!hit) throw new Error(`unexpected fetch ${input}`);
      return hit[1]();
    }),
  );
  return calls;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unavailable = () =>
  json({ error: { code: "places_unavailable", message: "Place search is not configured" } }, 503);

afterEach(() => vi.unstubAllGlobals());

const unity = {
  key: "foursquare:venue:abc",
  name: "Unity Coffee Roasters",
  detail: "Cascais, Portugal",
  lng: -9.4207,
  lat: 38.7012,
};

describe("searchPlaces", () => {
  test("uses our API when it answers", async () => {
    const calls = serve({ "/api/places/search": () => json([unity]) });
    expect(await searchPlaces("unity", near, "en")).toEqual([unity]);
    expect(calls).toHaveLength(1);
  });
});

describe("resolvePlace", () => {
  test("looks coordinates up only when the suggestion lacks them", async () => {
    const calls = serve({ "/api/places/details": () => json(unity) });
    const { lng: _lng, lat: _lat, ...bare } = unity;
    expect(await resolvePlace(unity, "en")).toEqual(unity);
    expect(calls).toHaveLength(0);
    expect(await resolvePlace(bare, "en")).toEqual(unity);
    expect(calls[0]).toContain("id=foursquare%3Avenue%3Aabc");
  });
});

describe("placeNameAt", () => {
  test("passes our API's empty answer on", async () => {
    const calls = serve({ "/api/places/name": () => json({ name: null }) });
    expect(await placeNameAt(near, "en")).toBeNull();
    expect(calls).toHaveLength(1);
  });

  test("leaves the name empty when our API cannot answer", async () => {
    const calls = serve({ "/api/places/name": unavailable });
    expect(await placeNameAt(near, "en")).toBeNull();
    expect(calls).toHaveLength(1);
  });
});
