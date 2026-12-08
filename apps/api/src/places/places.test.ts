import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { startTestApi } from "../testing.ts";

const api = await startTestApi({}, { STADIA_API_KEY: "test-key" });
const keyless = await startTestApi({ PLACES_LIMITER: 2 });
const busy = await startTestApi({ NOMINATIM_LIMITER: 0 });
afterAll(async () => {
  await api.dispose();
  await keyless.dispose();
  await busy.dispose();
});

const realFetch = globalThis.fetch;
afterEach(() => vi.unstubAllGlobals());

const picksPerUrl = (body: unknown): body is (url: URL) => unknown => typeof body === "function";

type Answer = { body: unknown; status?: number };

function hostsAnswer(answers: Record<string, Answer>) {
  const calls: URL[] = [];
  const inits: (RequestInit | undefined)[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      const answer = answers[url.hostname];
      if (!answer) return realFetch(input, init);
      calls.push(url);
      inits.push(init);
      const { body, status = 200 } = answer;
      return new Response(JSON.stringify(picksPerUrl(body) ? body(url) : body), { status });
    }),
  );
  return Object.assign(calls, { inits });
}

function stadiaAnswers(body: unknown, status = 200) {
  return hostsAnswer({ "api.stadiamaps.com": { body, status } });
}

const nominatimCafe = [
  {
    osm_type: "node",
    osm_id: 7,
    lat: "38.7107",
    lon: "-9.1427",
    name: "Café A Brasileira",
    address: { road: "Rua Garrett", house_number: "120", city: "Lisboa", country: "Portugal" },
  },
];

const feature = (properties: Record<string, unknown>, coordinates?: [number, number]) => ({
  type: "Feature",
  ...(coordinates ? { geometry: { type: "Point", coordinates } } : {}),
  properties: { gid: "foursquare:venue:abc", ...properties },
});

const query = "lat=38.70&lng=-9.42&lang=en";

describe("GET /api/places/search", () => {
  test("turns a Foursquare venue into a place and keeps the key off the client", async () => {
    const urls = stadiaAnswers({
      features: [
        feature(
          {
            name: "Unity Coffee Roasters",
            street: "Avenida 25 de Abril",
            housenumber: "181",
            locality: "Cascais",
            country: "Portugal",
          },
          [-9.4207, 38.7012],
        ),
      ],
    });
    const res = await api.request(`/api/places/search?q=unity%20coffee&${query}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual([
      {
        key: "foursquare:venue:abc",
        name: "Unity Coffee Roasters",
        detail: "Avenida 25 de Abril 181, Cascais, Portugal",
        lng: -9.4207,
        lat: 38.7012,
      },
    ]);
    expect(JSON.stringify(body)).not.toContain("test-key");
    const [url] = urls;
    expect(url?.pathname).toBe("/geocoding/v1/search");
    expect(url?.searchParams.get("api_key")).toBe("test-key");
    expect(url?.searchParams.get("focus.point.lon")).toBe("-9.42");
  });

  test("lists matches near the map first, then the rest of the world", async () => {
    const cafe = feature({ gid: "openstreetmap:venue:near", name: "Unity Coffee" }, [-9.42, 38.7]);
    const county = feature({ gid: "whosonfirst:county:far", name: "Coffee County" }, [-86, 35.5]);
    const urls = stadiaAnswers((url: URL) => ({
      features: url.searchParams.has("boundary.circle.radius") ? [cafe] : [county, cafe],
    }));
    const res = await api.request(`/api/places/search?q=coffee&${query}`);
    const names = ((await res.json()) as { name: string }[]).map((place) => place.name);
    expect(names).toEqual(["Unity Coffee", "Coffee County"]);
    const nearby = urls.find((url) => url.searchParams.has("boundary.circle.radius"));
    expect(nearby?.searchParams.get("boundary.circle.lon")).toBe("-9.42");
  });

  test("asks Nominatim from the server when Stadia is down", async () => {
    const calls = hostsAnswer({
      "api.stadiamaps.com": { body: { error: "boom" }, status: 502 },
      "nominatim.openstreetmap.org": { body: nominatimCafe },
    });
    const res = await api.request(`/api/places/search?q=brasileira&${query}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      {
        key: "osm:node:7",
        name: "Café A Brasileira",
        detail: "Rua Garrett 120, Lisboa, Portugal",
        lng: -9.1427,
        lat: 38.7107,
      },
    ]);
    const osm = calls.findIndex((url) => url.hostname === "nominatim.openstreetmap.org");
    expect(new Headers(calls.inits[osm]?.headers).get("user-agent")).toMatch(/^Sendquest\//);
    expect(calls[osm]?.searchParams.get("accept-language")).toBe("en");
  });

  test("goes straight to Nominatim without a Stadia key", async () => {
    const calls = hostsAnswer({
      "api.stadiamaps.com": { body: { features: [] } },
      "nominatim.openstreetmap.org": { body: nominatimCafe },
    });
    const res = await keyless.request(`/api/places/search?q=brasileira&${query}`);
    expect(res.status).toBe(200);
    expect(calls.map((url) => url.hostname)).toEqual(["nominatim.openstreetmap.org"]);
  });

  test("answers 503 once the app-wide Nominatim budget is spent", async () => {
    const calls = hostsAnswer({ "nominatim.openstreetmap.org": { body: nominatimCafe } });
    const res = await busy.request(`/api/places/search?q=brasileira&${query}`);
    expect(res.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  test("does not cache an answer it could not read", async () => {
    const stored = new Map<string, Response>();
    vi.stubGlobal("caches", {
      default: {
        match: async (key: string) => stored.get(key)?.clone(),
        put: async (key: string, res: Response) => void stored.set(key, res),
      },
    });
    const answer = vi.fn(async () => new Response("<html>busy</html>"));
    vi.stubGlobal("fetch", answer);
    const ask = () =>
      keyless.request(`/api/places/search?q=brasileira&${query}`, {
        headers: { "cf-connecting-ip": "203.0.113.60" },
      });
    expect((await ask()).status).toBe(503);
    expect((await ask()).status).toBe(503);
    expect(answer).toHaveBeenCalledTimes(2);
    expect(stored.size).toBe(0);
  });

  test("rejects a one-letter query", async () => {
    const res = await api.request(`/api/places/search?q=u&${query}`);
    expect(res.status).toBe(400);
  });
});

describe("GET /api/places/suggest", () => {
  test("never autocompletes through Nominatim", async () => {
    const calls = hostsAnswer({ "nominatim.openstreetmap.org": { body: nominatimCafe } });
    const res = await keyless.request(`/api/places/suggest?q=brasileira&${query}`, {
      headers: { "cf-connecting-ip": "203.0.113.50" },
    });
    expect(res.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  test("passes suggestions without coordinates through for a later lookup", async () => {
    stadiaAnswers({
      features: [feature({ name: "Unity Coffee Roasters", coarse_location: "Cascais, Portugal" })],
    });
    const res = await api.request(`/api/places/suggest?q=unity&${query}`);
    expect(await res.json()).toEqual([
      { key: "foursquare:venue:abc", name: "Unity Coffee Roasters", detail: "Cascais, Portugal" },
    ]);
  });
});

describe("GET /api/places/details", () => {
  test("404s when the id resolves to nothing", async () => {
    stadiaAnswers({ features: [] });
    const res = await api.request("/api/places/details?id=foursquare:venue:gone&lang=en");
    expect(res.status).toBe(404);
  });

  test("refuses an id that is not a Pelias gid without asking Stadia", async () => {
    const urls = stadiaAnswers({ features: [] });
    const res = await api.request("/api/places/details?id=zzz&lang=en");
    expect(res.status).toBe(400);
    expect(urls).toHaveLength(0);
  });
});

describe("GET /api/places/name", () => {
  test("names the spot by street when there is no venue", async () => {
    stadiaAnswers({ features: [feature({ street: "Rua Direita", housenumber: "4" }, [1, 2])] });
    const res = await api.request(`/api/places/name?${query}`);
    expect(await res.json()).toEqual({ name: "Rua Direita 4" });
  });

  test("refuses an empty coordinate instead of naming 0,0", async () => {
    const urls = stadiaAnswers({ features: [] });
    const res = await api.request("/api/places/name?lat=&lng=0&lang=en");
    expect(res.status).toBe(400);
    expect(urls).toHaveLength(0);
  });
});

test("place lookups have their own, tighter budget", async () => {
  hostsAnswer({ "nominatim.openstreetmap.org": { body: { error: "Unable to geocode" } } });
  const ask = () =>
    keyless.request(`/api/places/name?${query}`, {
      headers: { "cf-connecting-ip": "203.0.113.7" },
    });
  expect((await ask()).status).toBe(200);
  expect((await ask()).status).toBe(200);
  expect((await ask()).status).toBe(429);
});
