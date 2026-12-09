import { drizzle } from "drizzle-orm/d1";
import { migrate } from "drizzle-orm/d1/migrator";
import { getPlatformProxy } from "wrangler";
import { app } from "./app.ts";
import type { Bindings, LimiterName } from "./bindings.ts";

function countingLimiter(max: number): RateLimit {
  const hits = new Map<string, number>();
  return {
    async limit({ key }) {
      const count = (hits.get(key) ?? 0) + 1;
      hits.set(key, count);
      return { success: count <= max };
    },
  };
}

export const TEST_INDEX_HTML = `<!doctype html>
<html><head>
    <!-- preview -->
    <title>Sendquest</title>
    <!-- /preview -->
</head><body><div id="root"></div></body></html>`;

const fakeAssets: Fetcher = {
  fetch: async () => new Response(TEST_INDEX_HTML, { headers: { "content-type": "text/html" } }),
  connect: () => {
    throw new Error("not used in tests");
  },
};

/** Exact counters: the real limiter is approximate and would make limit tests flaky. */
export async function startTestApi(
  limits: Partial<Record<LimiterName, number>> = {},
  extra: Pick<Bindings, "STADIA_API_KEY"> = {},
) {
  const proxy = await getPlatformProxy<Bindings>({ configPath: "wrangler.jsonc", persist: false });
  await migrate(drizzle(proxy.env.DB), { migrationsFolder: "drizzle" });

  const env: Bindings = {
    DB: proxy.env.DB,
    ASSETS: fakeAssets,
    API_LIMITER: countingLimiter(limits.API_LIMITER ?? Number.POSITIVE_INFINITY),
    CREATE_LIMITER: countingLimiter(limits.CREATE_LIMITER ?? Number.POSITIVE_INFINITY),
    COMPLETE_LIMITER: countingLimiter(limits.COMPLETE_LIMITER ?? Number.POSITIVE_INFINITY),
    PLACES_LIMITER: countingLimiter(limits.PLACES_LIMITER ?? Number.POSITIVE_INFINITY),
    PREVIEW_LIMITER: countingLimiter(limits.PREVIEW_LIMITER ?? Number.POSITIVE_INFINITY),
    NOMINATIM_LIMITER: countingLimiter(limits.NOMINATIM_LIMITER ?? Number.POSITIVE_INFINITY),
    ...extra,
  };

  return {
    env,
    request: (path: string, init?: RequestInit) => app.request(path, init, env),
    dispose: () => proxy.dispose(),
  };
}
