import { app } from "./app.ts";
import type { Bindings } from "./bindings.ts";
import { createDb } from "./db/client.ts";
import { log } from "./log.ts";
import { deleteStalePacks } from "./packs/packs.repo.ts";
import { servePage } from "./pages/preview.ts";

export default {
  fetch: (request, env, ctx) =>
    new URL(request.url).pathname.startsWith("/api/")
      ? app.fetch(request, env, ctx)
      : servePage(request, env),
  scheduled: async (controller, env) => {
    const deleted = await deleteStalePacks(createDb(env.DB), new Date(controller.scheduledTime));
    log("info", "stale packs deleted", { deleted });
  },
} satisfies ExportedHandler<Bindings>;
