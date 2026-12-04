// Mirrors the bindings declared in wrangler.jsonc.
export type Bindings = {
  DB: D1Database;
};

export type AppEnv = { Bindings: Bindings };
