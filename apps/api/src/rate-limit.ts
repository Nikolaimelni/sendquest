import { createMiddleware } from "hono/factory";
import type { AppEnv, LimiterName } from "./bindings.ts";
import { AppError } from "./errors.ts";

// Cloudflare overwrites whatever the client sent here; only local dev goes without it.
export const clientKey = (ip: string | null | undefined) => ip ?? "local";

export const rateLimit = (name: LimiterName) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const { success } = await c.env[name].limit({
      key: clientKey(c.req.header("cf-connecting-ip")),
    });
    if (!success) throw new AppError("rate_limited", "Too many requests, try again in a minute");
    await next();
  });
