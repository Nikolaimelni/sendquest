import type { MapView } from "@sendquest/shared/geo";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../bindings.ts";

const degrees = (limit: number) =>
  z.string().trim().min(1).pipe(z.coerce.number<string>().min(-limit).max(limit));
const cfSchema = z.object({
  latitude: degrees(90),
  longitude: degrees(180),
  city: z.string().optional(),
});

export const hereRoutes = new Hono<AppEnv>().get("/", (c) => {
  c.header("cache-control", "private, no-store");
  const cf = cfSchema.safeParse(c.req.raw.cf);
  if (!cf.success) return c.body(null, 204);
  const { latitude, longitude, city } = cf.data;
  const view: MapView = { center: { lng: longitude, lat: latitude }, zoom: city ? 11 : 6 };
  return c.json(view);
});
