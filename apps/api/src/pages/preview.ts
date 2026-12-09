import { PAGE_HEADERS } from "@sendquest/shared/headers";
import { packIdSchema } from "@sendquest/shared/pack";
import type { Bindings } from "../bindings.ts";
import { createDb } from "../db/client.ts";
import { getPack } from "../packs/packs.repo.ts";

export type Preview = { title: string; description: string };

export const DEFAULT_PREVIEW: Preview = {
  title: "Sendquest: send someone quests on a real map",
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
  const indexing =
    page.pathname === "/"
      ? `<link rel="canonical" href="${escapeHtml(page.origin)}/" />`
      : `<meta name="robots" content="noindex" />`;
  return [
    `<title>${t}</title>`,
    indexing,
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

export const injectPreview = (html: string, tags: string) => html.replace(BLOCK, () => tags);

async function previewFor(url: URL, env: Bindings): Promise<Preview> {
  const id = packIdSchema.safeParse(/^\/play\/([^/]+)\/?$/.exec(url.pathname)?.[1]);
  if (!id.success) return DEFAULT_PREVIEW;
  const { success } = await env.PREVIEW_LIMITER.limit({ key: id.data });
  if (!success) return DEFAULT_PREVIEW;
  const pack = await getPack(createDb(env.DB), id.data, null).catch(() => null);
  return pack ? packPreview(pack.fromName, pack.toName, pack.quests.length) : DEFAULT_PREVIEW;
}

export async function servePage(request: Request, env: Bindings): Promise<Response> {
  const url = new URL(request.url);
  const asset = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!asset.ok) return asset;
  const html = injectPreview(await asset.text(), previewTags(await previewFor(url, env), url));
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
