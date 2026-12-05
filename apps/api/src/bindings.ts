import type { Db } from "./db/client.ts";

export type Bindings = {
  DB: D1Database;
};

export type AppEnv = { Bindings: Bindings; Variables: { db: Db } };
