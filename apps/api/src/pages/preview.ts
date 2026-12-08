import { packIdSchema } from "@sendquest/shared/pack";
import type { Bindings } from "../bindings.ts";
import { createDb } from "../db/client.ts";
import { getPack } from "../packs/packs.repo.ts";
import { clientKey } from "../rate-limit.ts";

// Cloudflare skips apps/web/public/_headers for responses from Worker code, so these pages
// carry a copy. preview.test.ts fails if the two drift apart.
export const PAGE_HEADERS: Record<string, string> = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; connect-src 'self' https://tiles.openfreemap.org https://nominatim.openstreetmap.org; font-src 'self' data:; form-action 'self'; frame-ancestors 'none'; img-src 'self' data: blob:; object-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; child-src blob:; upgrade-insecure-requests",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "geolocation=(self), camera=(), microphone=(), payment=(), usb=()",
};

export type Preview = { title: string; description: string };

export const DEFAULT_PREVIEW: Preview = {
  title: "Sendquest",
  description: "Drop quests on a real map of your city and send them to someone you like.",
};

const BLOCK = /<!-- preview -->[\s\S]*?<!-- \/preview -->/;

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The pack's message stays out: a preview can land in a group chat the recipient is not in. */
export function packPreview(fromName: string, toName: string, quests: number): Preview {
  return {
    title: `${fromName} sent ${toName} ${quests} ${quests === 1 ? "quest" : "quests"}`,
    description: "Open the link and play them on a real map, like a game. Sendquest",
  };
}

export function previewTags({ title, description }: Preview, page: URL): string {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const image = new URL("/og.jpg", page).href;
  return [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Sendquest" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${escapeHtml(page.origin + page.pathname)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
}

export const injectPreview = (html: string, tags: string) => html.replace(BLOCK, tags);

async function previewFor(request: Request, url: URL, env: Bindings): Promise<Preview> {
  const id = packIdSchema.safeParse(/^\/play\/([^/]+)\/?$/.exec(url.pathname)?.[1]);
  if (!id.success) return DEFAULT_PREVIEW;
  const { success } = await env.API_LIMITER.limit({
    key: clientKey(request.headers.get("cf-connecting-ip")),
  });
  if (!success) return DEFAULT_PREVIEW;
  const pack = await getPack(createDb(env.DB), id.data, null).catch(() => null);
  return pack ? packPreview(pack.fromName, pack.toName, pack.quests.length) : DEFAULT_PREVIEW;
}

export async function servePage(request: Request, env: Bindings): Promise<Response> {
  const url = new URL(request.url);
  const asset = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!asset.ok) return asset;
  const html = injectPreview(
    await asset.text(),
    previewTags(await previewFor(request, url, env), url),
  );
  const headers = new Headers(asset.headers);
  headers.delete("content-length");
  headers.delete("etag");
  headers.set("cache-control", "no-cache");
  // Vite's dev server injects an inline refresh script that this CSP would block.
  if (!import.meta.env.DEV) {
    for (const [name, value] of Object.entries(PAGE_HEADERS)) headers.set(name, value);
  }
  return new Response(html, { status: 200, headers });
}
