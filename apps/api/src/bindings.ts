import type { Db } from "./db/client.ts";

export type Bindings = {
  DB: D1Database;
  API_LIMITER: RateLimit;
  CREATE_LIMITER: RateLimit;
  COMPLETE_LIMITER: RateLimit;
  PLACES_LIMITER: RateLimit;
  NOMINATIM_LIMITER: RateLimit;
  STADIA_API_KEY?: string;
};

export type LimiterName = Exclude<keyof Bindings, "DB" | "STADIA_API_KEY">;

export type AppEnv = { Bindings: Bindings; Variables: { db: Db } };
