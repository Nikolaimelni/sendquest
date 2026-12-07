import type { Db } from "./db/client.ts";

export type Bindings = {
  DB: D1Database;
  NOMINATIM_LIMITER: RateLimit;
  /** Secret, set with `wrangler secret put`; locally from .dev.vars. Optional on purpose. */
  STADIA_API_KEY?: string;
};

export type AppEnv = { Bindings: Bindings; Variables: { db: Db } };
