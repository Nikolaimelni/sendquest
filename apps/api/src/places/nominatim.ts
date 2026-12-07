import type { LngLat } from "@sendquest/shared/geo";
import type { Place } from "@sendquest/shared/place";
import { z } from "zod";
import { AppError } from "../errors.ts";
import { log } from "../log.ts";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const USER_AGENT = "Sendquest/1.0 (+https://sendquest.app)";
const TIMEOUT_MS = 6000;
const CACHE_SECONDS = 7 * 24 * 60 * 60;

const addressSchema = z
  .object({
    road: z.string().optional(),
    pedestrian: z.string().optional(),
    house_number: z.string().optional(),
    city: z.string().optional(),
    town: z.string().optional(),
    village: z.string().optional(),
    country: z.string().optional(),
  })
  .optional();

const resultSchema = z.object({
  osm_type: z.string().optional(),
  osm_id: z.number(),
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  name: z.string().optional(),
  address: addressSchema,
});
type Result = z.infer<typeof resultSchema>;

function toPlace(result: Result): Place | null {
  const a = result.address ?? {};
  const streetLine = [a.road ?? a.pedestrian, a.house_number].filter(Boolean).join(" ");
  const name = result.name || streetLine;
  if (!name) return null;
  return {
    key: `osm:${result.osm_type ?? "x"}:${result.osm_id}`,
    name,
    detail: [result.name ? streetLine : null, a.city ?? a.town ?? a.village, a.country]
      .filter(Boolean)
      .join(", "),
    lng: result.lon,
    lat: result.lat,
  };
}

export type Gate = { limit: () => Promise<boolean> };

async function call(gate: Gate, path: string, params: Record<string, string | number>) {
  const url = new URL(`${NOMINATIM}/${path}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");

  const cache = typeof caches === "undefined" ? undefined : caches.default;
  const cached = await cache?.match(url.href);
  if (cached) return cached.json();

  if (!(await gate.limit())) {
    throw new AppError("places_unavailable", "Place search is busy, try again in a moment");
  }
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, referer: "https://sendquest.app/" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => null);
  if (!res?.ok) {
    log("warn", "nominatim request failed", { path, status: res?.status ?? null });
    throw new AppError("places_unavailable", `Nominatim answered ${res?.status ?? "nothing"}`);
  }
  const body: unknown = await res.json().catch(() => null);
  if (body === null) throw new AppError("places_unavailable", "Unexpected Nominatim response");
  await cache?.put(
    url.href,
    new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json", "cache-control": `max-age=${CACHE_SECONDS}` },
    }),
  );
  return body;
}

export async function searchOsm(gate: Gate, text: string, at: LngLat, lang: string) {
  const box = [at.lng - 0.3, at.lat + 0.2, at.lng + 0.3, at.lat - 0.2].map((n) => n.toFixed(4));
  const body = await call(gate, "search", {
    q: text,
    limit: 6,
    viewbox: box.join(","),
    "accept-language": lang,
  });
  const parsed = z.array(resultSchema).safeParse(body);
  if (!parsed.success) throw new AppError("places_unavailable", "Unexpected Nominatim response");
  return parsed.data.map(toPlace).filter((p) => p !== null);
}

export async function nameAtOsm(gate: Gate, at: LngLat, lang: string): Promise<string | null> {
  const body = await call(gate, "reverse", {
    lat: at.lat.toFixed(5),
    lon: at.lng.toFixed(5),
    zoom: 18,
    "accept-language": lang,
  });
  const parsed = resultSchema.safeParse(body);
  return parsed.success ? (toPlace(parsed.data)?.name ?? null) : null;
}
