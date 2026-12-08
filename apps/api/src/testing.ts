import { drizzle } from "drizzle-orm/d1";
import { migrate } from "drizzle-orm/d1/migrator";
import { getPlatformProxy } from "wrangler";
import { app } from "./app.ts";
import type { Bindings } from "./bindings.ts";

/** A real D1 (SQLite in workerd, in memory) with the checked-in migrations applied. */
export async function startTestApi(extra: Pick<Bindings, "STADIA_API_KEY"> = {}) {
  const proxy = await getPlatformProxy<Bindings>({ configPath: "wrangler.jsonc", persist: false });
  await migrate(drizzle(proxy.env.DB), { migrationsFolder: "drizzle" });

  const env: Bindings = {
    DB: proxy.env.DB,
    NOMINATIM_LIMITER: { limit: async () => ({ success: true }) },
    ...extra,
  };

  return {
    env,
    request: (path: string, init?: RequestInit) => app.request(path, init, env),
    dispose: () => proxy.dispose(),
  };
}
