import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./bindings.ts";
import { createDb } from "./db/client.ts";
import { AppError } from "./errors.ts";
import { log } from "./log.ts";
import { packRoutes } from "./packs/packs.routes.ts";
import { hereRoutes } from "./places/here.ts";
import { placeRoutes } from "./places/places.routes.ts";
import { rateLimit } from "./rate-limit.ts";

// Only /api/* reaches the Worker. The page itself is a static asset, and its CSP lives in
// apps/web/public/_headers.
const HTTP_CODES: Partial<Record<number, string>> = {
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  405: "method_not_allowed",
  413: "payload_too_large",
  429: "rate_limited",
};

export const app = new Hono<AppEnv>().basePath("/api");

app.use(secureHeaders());
app.use(rateLimit("API_LIMITER"));
app.use(
  bodyLimit({
    maxSize: 64 * 1024,
    onError: () => {
      throw new AppError("payload_too_large", "Request body is too large");
    },
  }),
);
app.use(async (c, next) => {
  c.set("db", createDb(c.env.DB));
  await next();
});

app.get("/health", async (c) => {
  await c.env.DB.prepare("select 1").first();
  return c.json({ status: "ok" });
});

app.route("/packs", packRoutes);
app.route("/places", placeRoutes);
app.route("/here", hereRoutes);

app.notFound((c) => c.json({ error: { code: "not_found", message: "No such route" } }, 404));

app.onError((err, c) => {
  if (err instanceof AppError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof HTTPException && err.status < 500) {
    const code = HTTP_CODES[err.status] ?? "bad_request";
    return c.json({ error: { code, message: err.message } }, err.status);
  }
  const detail = err instanceof Error ? (err.stack ?? err.message) : String(err);
  log("error", "unhandled error", { path: c.req.path, err: detail });
  return c.json({ error: { code: "internal", message: "Something broke" } }, 500);
});
