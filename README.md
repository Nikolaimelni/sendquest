# Sendquest

https://sendquest.app

![A quest passed in the player](docs/preview.jpg)

Drop a few quests on a real map of your city, coffee, flowers, a sunset somewhere, and send them to someone as one link. They open it and play it like a game: walk to each spot, check in, collect hearts, respect or cash. No accounts, no app.

React 19, Vite and MapLibre in front, one Cloudflare Worker (Hono, D1 through Drizzle) behind it, zod schemas shared between the two.

```sh
pnpm install
pnpm dev    # http://localhost:5173, applies the local D1 migrations first
```

Checks: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, and `pnpm e2e` for Playwright. Place search goes through Stadia Maps when `apps/api/.dev.vars` has a key (see `.dev.vars.example`), otherwise straight to Nominatim. Pushes to `main` deploy to Cloudflare from GitHub Actions.
