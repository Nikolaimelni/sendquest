import type { Context } from "hono";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../bindings.ts";
import { AppError, parseInput } from "../errors.ts";
import { rateLimit } from "../rate-limit.ts";
import { type Gate, nameAtOsm, searchOsm } from "./nominatim.ts";
import { details, nameAt, search, suggest } from "./stadia.ts";

// Coercion alone reads an empty "lat=" as 0 and answers for a spot in the Gulf of Guinea.
const coordinate = (limit: number) =>
  z.string().trim().min(1).pipe(z.coerce.number<string>().min(-limit).max(limit));
const point = {
  lat: coordinate(90),
  lng: coordinate(180),
  lang: z.string().regex(/^[a-z]{2}$/),
};
const textQuery = z.object({ q: z.string().trim().min(2).max(120), ...point });
const detailsQuery = z.object({
  id: z
    .string()
    .max(200)
    .regex(/^[a-z]+:[a-z]+:\S+$/),
  lang: point.lang,
});
const nameQuery = z.object(point);

function stadiaKey(c: Context<AppEnv>): string {
  const key = c.env.STADIA_API_KEY;
  if (!key) throw new AppError("places_unavailable", "Place search is not configured");
  return key;
}

const osmGate = (c: Context<AppEnv>): Gate => ({
  limit: async () => (await c.env.NOMINATIM_LIMITER.limit({ key: "nominatim" })).success,
});

async function stadiaOrOsm<T>(
  c: Context<AppEnv>,
  stadia: (key: string) => Promise<T>,
  osm: () => Promise<T>,
) {
  const key = c.env.STADIA_API_KEY;
  if (!key) return osm();
  try {
    return await stadia(key);
  } catch (err) {
    if (err instanceof AppError && err.code === "places_unavailable") return osm();
    throw err;
  }
}

export const placeRoutes = new Hono<AppEnv>()
  .use(rateLimit("PLACES_LIMITER"))
  .get("/suggest", async (c) => {
    const { q, lat, lng, lang } = parseInput(textQuery, c.req.query());
    return c.json(await suggest(stadiaKey(c), q, { lat, lng }, lang));
  })
  .get("/search", async (c) => {
    const { q, lat, lng, lang } = parseInput(textQuery, c.req.query());
    const at = { lat, lng };
    return c.json(
      await stadiaOrOsm(
        c,
        (key) => search(key, q, at, lang),
        () => searchOsm(osmGate(c), q, at, lang),
      ),
    );
  })
  .get("/details", async (c) => {
    const { id, lang } = parseInput(detailsQuery, c.req.query());
    return c.json(await details(stadiaKey(c), id, lang));
  })
  .get("/name", async (c) => {
    const { lat, lng, lang } = parseInput(nameQuery, c.req.query());
    const at = { lat, lng };
    const name = await stadiaOrOsm(
      c,
      (key) => nameAt(key, at, lang),
      () => nameAtOsm(osmGate(c), at, lang),
    );
    return c.json({ name });
  });
