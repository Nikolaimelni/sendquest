import type { LngLat } from "@sendquest/shared/geo";
import type { Place, Suggestion } from "@sendquest/shared/place";
import { z } from "zod";
import { AppError } from "../errors.ts";
import { log } from "../log.ts";

const STADIA = "https://api.stadiamaps.com/geocoding";
const TIMEOUT_MS = 5000;

const featureSchema = z.object({
  // v2 autocomplete may leave geometry out; the details lookup fills it in on pick.
  geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }).nullish(),
  properties: z.object({
    gid: z.string(),
    name: z.string().optional(),
    street: z.string().optional(),
    housenumber: z.string().optional(),
    locality: z.string().optional(),
    country: z.string().optional(),
    coarse_location: z.string().optional(),
  }),
});
type Feature = z.infer<typeof featureSchema>;

const responseSchema = z.object({ features: z.array(featureSchema) });

type Params = Record<string, string | number>;

async function call(key: string, path: string, params: Params): Promise<Feature[]> {
  const url = new URL(`${STADIA}/${path}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  url.searchParams.set("api_key", key);
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
  if (!res?.ok) {
    log("warn", "stadia request failed", { path, status: res?.status ?? null });
    throw new AppError("places_unavailable", `Stadia answered ${res?.status ?? "nothing"}`);
  }
  const parsed = responseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new AppError("places_unavailable", "Unexpected Stadia response");
  return parsed.data.features;
}

function toSuggestion({ geometry, properties: p }: Feature): Suggestion | null {
  const streetLine = [p.street, p.housenumber].filter(Boolean).join(" ");
  const name = p.name || streetLine;
  if (!name) return null;
  const detail =
    p.coarse_location ??
    [name === streetLine ? null : streetLine, p.locality, p.country].filter(Boolean).join(", ");
  const suggestion: Suggestion = { key: p.gid, name, detail };
  if (geometry) {
    const [lng, lat] = geometry.coordinates;
    return { ...suggestion, lng, lat };
  }
  return suggestion;
}

const toPlace = (feature: Feature): Place | null => {
  const s = toSuggestion(feature);
  return s && s.lng !== undefined && s.lat !== undefined ? { ...s, lng: s.lng, lat: s.lat } : null;
};

const near = (at: LngLat) => ({ "focus.point.lat": at.lat, "focus.point.lon": at.lng });

export async function suggest(key: string, text: string, at: LngLat, lang: string) {
  const features = await call(key, "v2/autocomplete", { text, ...near(at), lang, size: 6 });
  return features.map(toSuggestion).filter((s) => s !== null);
}

// Full search ranks a namesake town abroad above the café next door, so a search bounded
// to the map runs too and its matches go first.
const NEARBY_KM = 30;
const SEARCH_LIMIT = 8;

export async function search(key: string, text: string, at: LngLat, lang: string) {
  const params = { text, ...near(at), lang, size: 6 };
  const [nearby, anywhere] = await Promise.all([
    call(key, "v1/search", {
      ...params,
      "boundary.circle.lat": at.lat,
      "boundary.circle.lon": at.lng,
      "boundary.circle.radius": NEARBY_KM,
    }),
    call(key, "v1/search", params),
  ]);
  const seen = new Set<string>();
  const unique = [...nearby, ...anywhere].filter(({ properties: { gid } }) => {
    if (seen.has(gid)) return false;
    seen.add(gid);
    return true;
  });
  return unique
    .map(toPlace)
    .filter((p) => p !== null)
    .slice(0, SEARCH_LIMIT);
}

export async function details(key: string, gid: string, lang: string): Promise<Place> {
  const [feature] = await call(key, "v2/place_details", { ids: gid, lang });
  const place = feature ? toPlace(feature) : null;
  if (!place) throw new AppError("place_not_found", "No place with this id");
  return place;
}

export async function nameAt(key: string, at: LngLat, lang: string): Promise<string | null> {
  const [feature] = await call(key, "v1/reverse", {
    "point.lat": at.lat,
    "point.lon": at.lng,
    layers: "venue,address,street",
    lang,
    size: 1,
  });
  return feature ? (toSuggestion(feature)?.name ?? null) : null;
}
