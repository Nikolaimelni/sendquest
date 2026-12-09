import { randomUUID } from "node:crypto";
import type { PackInput } from "@sendquest/shared/pack";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { startTestApi } from "../testing.ts";
import { DEFAULT_PREVIEW, injectPreview, packPreview, previewTags, servePage } from "./preview.ts";

const api = await startTestApi({ PREVIEW_LIMITER: 3 });
afterAll(() => api.dispose());

const page = new URL("https://sendquest.test/play/abc");

describe("previewTags", () => {
  test("escapes names so they cannot leave the attribute or the title", () => {
    const tags = previewTags(packPreview(`"><script>alert(1)</script>`, "Lena & co", 2), page);
    expect(tags).not.toContain("<script>");
    expect(tags).toContain("&#34;&#62;&#60;script&#62;");
    expect(tags).toContain("Lena &#38; co");
  });

  test("points the image at an absolute URL and drops the query from og:url", () => {
    const tags = previewTags(packPreview("Max", "Lena", 1), new URL("https://a.test/play/x?utm=1"));
    expect(tags).toContain(`content="https://a.test/og.jpg"`);
    expect(tags).toContain(`og:url" content="https://a.test/play/x"`);
    expect(tags).toContain("Max sent Lena 1 quest<");
  });

  test("lets search engines index the home page and nothing else", () => {
    const home = previewTags(DEFAULT_PREVIEW, new URL("https://a.test/?utm=1"));
    expect(home).toContain(`<link rel="canonical" href="https://a.test/" />`);
    expect(home).not.toContain("noindex");
    expect(previewTags(packPreview("Max", "Lena", 1), page)).toContain(
      `<meta name="robots" content="noindex" />`,
    );
  });
});

test("injectPreview replaces only the marked block", () => {
  const html = "<head><!-- preview --><title>x</title><!-- /preview --><link></head>";
  expect(injectPreview(html, "<title>y</title>")).toBe("<head><title>y</title><link></head>");
});

test("dollar signs in a name stay text instead of pulling in the rest of the page", () => {
  const html = `<head><!-- preview --><title>x</title><!-- /preview --></head><body id="root">`;
  for (const name of ["Max$'", "Max$`", "Max$&"]) {
    const page = injectPreview(
      html,
      previewTags(packPreview(name, "Lena", 1), new URL("https://a.test/play/x")),
    );
    expect(page.match(/id="root"/g)).toHaveLength(1);
    expect(page).toContain(`content="Max$`);
  }
});

describe("servePage", () => {
  const pack: PackInput = {
    fromName: "Max",
    toName: "Lena",
    brief: "Our secret plan",
    sequential: false,
    quests: [1, 2, 3].map((n) => ({
      id: randomUUID() as PackInput["quests"][number]["id"],
      category: "food",
      title: `Quest ${n}`,
      note: "",
      placeName: "",
      lng: 13.4,
      lat: 52.5,
      reward: 1,
      rewardKind: "cash",
      checkIn: false,
    })),
  };

  let packId = "";

  beforeAll(async () => {
    const res = await api.request("/api/packs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pack),
    });
    packId = ((await res.json()) as { id: string }).id;
  });

  const serve = (path: string) => servePage(new Request(`https://sendquest.test${path}`), api.env);

  test("names the sender and recipient for a pack, and never the brief", async () => {
    const html = await (await serve(`/play/${packId}`)).text();
    expect(html).toContain("<title>Max sent Lena 3 quests</title>");
    expect(html).not.toContain("secret");
  });

  test("falls back to the generic preview for unknown or malformed ids", async () => {
    for (const path of ["/play/AAAAAAAAAAA", "/play/%3Cscript%3E", "/"]) {
      const res = await serve(path);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain(
        "<title>Sendquest: send someone quests on a real map</title>",
      );
    }
  });

  test("still serves the page once the pack is over its lookup budget", async () => {
    const created = await api.request("/api/packs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...pack,
        quests: pack.quests.map((q) => ({ ...q, id: randomUUID() })),
      }),
    });
    const { id } = (await created.json()) as { id: string };
    const visit = () => serve(`/play/${id}`);
    for (let i = 0; i < 3; i++) expect(await (await visit()).text()).toContain("Max sent Lena");
    const res = await visit();
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(
      "<title>Sendquest: send someone quests on a real map</title>",
    );
  });
});
