import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./bindings.ts";
import { log } from "./log.ts";

// Only /api/* reaches the Worker; everything else is served as a static asset.
export const app = new Hono<AppEnv>().basePath("/api");

app.use(secureHeaders());

app.get("/health", async (c) => {
  await c.env.DB.prepare("select 1").first();
  return c.json({ status: "ok" });
});

app.notFound((c) => c.json({ error: { code: "not_found", message: "No such route" } }, 404));

app.onError((err, c) => {
  log("error", "unhandled error", { path: c.req.path, err: String(err) });
  return c.json({ error: { code: "internal", message: "Something broke" } }, 500);
});
