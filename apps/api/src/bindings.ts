import type { Db } from "./db/client.ts";

export type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
  API_LIMITER: RateLimit;
  CREATE_LIMITER: RateLimit;
  COMPLETE_LIMITER: RateLimit;
  PLACES_LIMITER: RateLimit;
  PREVIEW_LIMITER: RateLimit;
  NOMINATIM_LIMITER: RateLimit;
  STADIA_API_KEY?: string;
};

export type LimiterName = {
  [K in keyof Bindings]-?: Bindings[K] extends RateLimit ? K : never;
}[keyof Bindings];

export type AppEnv = { Bindings: Bindings; Variables: { db: Db } };
