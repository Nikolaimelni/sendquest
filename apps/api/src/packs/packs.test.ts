import { randomUUID } from "node:crypto";
import type { PackId, PackInput, QuestId, QuestInput } from "@sendquest/shared/pack";
import { afterAll, describe, expect, test } from "vitest";
import { createDb } from "../db/client.ts";
import { startTestApi } from "../testing.ts";
import { deleteStalePacks, updatePack } from "./packs.repo.ts";

const api = await startTestApi();
afterAll(() => api.dispose());

type Call = { body?: object; headers?: Record<string, string> };

async function call(method: string, url: string, { body, headers = {} }: Call = {}) {
  const res = await api.request(url, {
    method,
    headers: body ? { "content-type": "application/json", ...headers } : headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  // why: tests read arbitrary response fields, and the expectations themselves check the shape.
  // biome-ignore lint/suspicious/noExplicitAny: see the line above.
  const json: any = await res.json();
  return { status: res.status, json };
}

const quest = (title: string, reward = 1): QuestInput => ({
  id: randomUUID() as QuestId,
  category: "food",
  title,
  note: "",
  placeName: "Markthalle Neun",
  lng: 13.4316,
  lat: 52.5022,
  reward,
  rewardKind: "hearts",
  checkIn: false,
});

const packInput = (overrides: Partial<PackInput> = {}): PackInput => ({
  fromName: "Max",
  toName: "Lena",
  brief: "Saturday plan",
  sequential: false,
  quests: [quest("Get her coffee", 2), quest("Pick up flowers", 3)],
  ...overrides,
});

async function create(body: object = packInput()) {
  const res = await call("POST", "/api/packs", { body });
  expect(res.status).toBe(201);
  return res.json as { id: string; editToken: string };
}

const auth = (token: string) => ({ authorization: `Bearer ${token}` });

async function versionOf(id: string): Promise<string> {
  return (await call("GET", `/api/packs/${id}`)).json.updatedAt;
}

const editing = async (id: string, token: string) => ({
  ...auth(token),
  "if-match": `"${await versionOf(id)}"`,
});

describe("POST /api/packs", () => {
  test("returns an id and an edit token", async () => {
    const created = await create();
    expect(created.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
    expect(created.editToken.length).toBeGreaterThanOrEqual(32);
  });

  test("rejects a pack without quests", async () => {
    const res = await call("POST", "/api/packs", { body: packInput({ quests: [] }) });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe("invalid_input");
  });

  test("answers malformed JSON with a 400, not a crash", async () => {
    const res = await api.request("/api/packs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not json",
    });
    expect(res.status).toBe(400);
  });

  test("keeps each quest's reward kind and refuses one it does not know", async () => {
    const quests = [
      quest("Get her coffee"),
      { ...quest("Buy caviar", 3), rewardKind: "cash" as const },
    ];
    const { id } = await create(packInput({ quests }));
    const kinds = (await call("GET", `/api/packs/${id}`)).json.quests.map(
      (q: { rewardKind: string }) => q.rewardKind,
    );
    expect(kinds).toEqual(["hearts", "cash"]);
    const gold = { ...quest("Rob a bank"), rewardKind: "gold" };
    const res = await call("POST", "/api/packs", { body: { ...packInput(), quests: [gold] } });
    expect(res.status).toBe(400);
  });

  test("rejects coordinates off the planet", async () => {
    const bad = { ...quest("Moon base"), lat: 123 };
    const res = await call("POST", "/api/packs", { body: { ...packInput(), quests: [bad] } });
    expect(res.status).toBe(400);
  });

  test("never stores the edit token in plain text", async () => {
    const { editToken } = await create();
    const rows = await api.env.DB.prepare("select edit_token_hash from packs").all();
    expect(rows.results.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows.results)).not.toContain(editToken);
  });

  test("answers a quest id another pack owns with a 409, not a crash", async () => {
    const stranger = packInput();
    await create(stranger);
    const res = await call("POST", "/api/packs", { body: packInput({ quests: stranger.quests }) });
    expect(res.status).toBe(409);
    expect(res.json.error.code).toBe("quest_id_taken");
  });
});

describe("GET /api/packs/:id", () => {
  test("returns quests in order without edit rights", async () => {
    const { id } = await create();
    const res = await call("GET", `/api/packs/${id}`);
    expect(res.status).toBe(200);
    const pack = res.json;
    expect(pack.canEdit).toBe(false);
    expect(pack.quests.map((q: { title: string }) => q.title)).toEqual([
      "Get her coffee",
      "Pick up flowers",
    ]);
  });

  test("grants edit rights only with the right token", async () => {
    const { id, editToken } = await create();
    const good = await call("GET", `/api/packs/${id}`, { headers: auth(editToken) });
    const bad = await call("GET", `/api/packs/${id}`, { headers: auth("x".repeat(32)) });
    expect(good.json.canEdit).toBe(true);
    expect(bad.json.canEdit).toBe(false);
  });

  test("404s on an unknown id", async () => {
    const res = await call("GET", "/api/packs/AAAAAAAAAAA");
    expect(res.status).toBe(404);
    expect(res.json.error.code).toBe("pack_not_found");
  });
});

describe("PUT /api/packs/:id", () => {
  test("refuses without the edit token", async () => {
    const { id } = await create();
    const res = await call("PUT", `/api/packs/${id}`, { body: packInput() });
    expect(res.status).toBe(401);
  });

  test("refuses another pack's token", async () => {
    const first = await create();
    const second = await create();
    const res = await call("PUT", `/api/packs/${first.id}`, {
      body: packInput(),
      headers: { ...auth(second.editToken), "if-match": await versionOf(first.id) },
    });
    expect(res.status).toBe(401);
  });

  test("keeps progress on edited quests and drops removed ones", async () => {
    const input = packInput();
    const [coffee, flowers] = input.quests;
    if (!coffee || !flowers) throw new Error("fixture needs two quests");
    const { id, editToken } = await create(input);
    await call("POST", `/api/packs/${id}/quests/${coffee.id}/complete`);

    const edited = packInput({
      quests: [{ ...coffee, title: "Get her a flat white" }, quest("Find a bookshop")],
    });
    const res = await call("PUT", `/api/packs/${id}`, {
      body: edited,
      headers: await editing(id, editToken),
    });

    expect(res.status).toBe(200);
    const pack = res.json;
    expect(pack.quests).toHaveLength(2);
    expect(pack.quests[0].title).toBe("Get her a flat white");
    expect(pack.quests[0].completedAt).not.toBeNull();
    expect(pack.quests[1].title).toBe("Find a bookshop");
  });

  test("will not adopt a quest id from another pack", async () => {
    const stranger = packInput();
    await create(stranger);
    const { id, editToken } = await create();
    const res = await call("PUT", `/api/packs/${id}`, {
      body: packInput({ quests: stranger.quests }),
      headers: await editing(id, editToken),
    });
    expect(res.status).toBe(409);
    expect(res.json.error.code).toBe("quest_id_taken");
  });

  test("refuses a save without the version it was based on", async () => {
    const { id, editToken } = await create();
    const res = await call("PUT", `/api/packs/${id}`, {
      body: packInput(),
      headers: auth(editToken),
    });
    expect(res.status).toBe(400);
  });

  test("lets only the first of two saves from the same version through", async () => {
    const { id, editToken } = await create();
    const headers = await editing(id, editToken);
    const first = await call("PUT", `/api/packs/${id}`, {
      body: packInput({ brief: "first tab" }),
      headers,
    });
    const second = await call("PUT", `/api/packs/${id}`, {
      body: packInput({ brief: "second tab" }),
      headers,
    });
    expect(first.status).toBe(200);
    expect(first.json.updatedAt).not.toBe(headers["if-match"].replaceAll('"', ""));
    expect(second.status).toBe(409);
    expect(second.json.error.code).toBe("pack_changed");
    expect((await call("GET", `/api/packs/${id}`)).json.brief).toBe("first tab");
  });

  test("gives the version back when the save itself fails", async () => {
    const { id, editToken } = await create();
    const seen = await versionOf(id);
    const db = createDb(api.env.DB);
    const broken = Object.assign(Object.create(db), {
      batch: () => Promise.reject(new Error("d1 went away")),
    });
    await expect(
      updatePack(broken, id as PackId, editToken, new Date(seen), packInput()),
    ).rejects.toThrow("d1 went away");
    expect(await versionOf(id)).toBe(seen);
  });
});

describe("DELETE /api/packs/:id", () => {
  test("needs the pack's own token", async () => {
    const { id } = await create();
    const other = await create();
    expect((await call("DELETE", `/api/packs/${id}`)).status).toBe(401);
    const res = await api.request(`/api/packs/${id}`, {
      method: "DELETE",
      headers: auth(other.editToken),
    });
    expect(res.status).toBe(401);
  });

  test("removes the pack and its quests", async () => {
    const { id, editToken } = await create();
    const res = await api.request(`/api/packs/${id}`, {
      method: "DELETE",
      headers: auth(editToken),
    });
    expect(res.status).toBe(204);
    expect((await call("GET", `/api/packs/${id}`)).status).toBe(404);
    const left = await api.env.DB.prepare("select count(*) as n from quests where pack_id = ?")
      .bind(id)
      .first<{ n: number }>();
    expect(left?.n).toBe(0);
  });
});

describe("deleteStalePacks", () => {
  test("drops packs untouched for a year and keeps ones played since", async () => {
    const idle = await create();
    const input = packInput();
    const played = await create(input);
    await api.env.DB.prepare("update packs set updated_at = 0 where id in (?, ?)")
      .bind(idle.id, played.id)
      .run();
    await call("POST", `/api/packs/${played.id}/quests/${input.quests[0]?.id}/complete`);

    await deleteStalePacks(createDb(api.env.DB), new Date());

    expect((await call("GET", `/api/packs/${idle.id}`)).status).toBe(404);
    expect((await call("GET", `/api/packs/${played.id}`)).status).toBe(200);
  });
});

describe("POST /api/packs/:id/quests/:questId/complete", () => {
  test("marks the quest done once, even on a double tap", async () => {
    const input = packInput();
    const target = input.quests[0];
    if (!target) throw new Error("fixture needs a quest");
    const { id } = await create(input);
    const url = `/api/packs/${id}/quests/${target.id}/complete`;

    const first = (await call("POST", url)).json;
    const second = (await call("POST", url)).json;

    expect(first.quests[0].completedAt).not.toBeNull();
    expect(second.quests[0].completedAt).toBe(first.quests[0].completedAt);
  });

  test("blocks a locked quest in a sequential pack", async () => {
    const input = packInput({ sequential: true });
    const later = input.quests[1];
    if (!later) throw new Error("fixture needs two quests");
    const { id } = await create(input);
    const res = await call("POST", `/api/packs/${id}/quests/${later.id}/complete`);
    expect(res.status).toBe(409);
    expect(res.json.error.code).toBe("quest_locked");
  });

  test("opens the next quest once the earlier one is done", async () => {
    const input = packInput({ sequential: true });
    const [first, later] = input.quests;
    if (!first || !later) throw new Error("fixture needs two quests");
    const { id } = await create(input);
    await call("POST", `/api/packs/${id}/quests/${first.id}/complete`);
    const res = await call("POST", `/api/packs/${id}/quests/${later.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.json.quests[1].completedAt).not.toBeNull();
  });

  test("404s on a quest from another pack", async () => {
    const other = packInput();
    await create(other);
    const { id } = await create();
    const res = await call("POST", `/api/packs/${id}/quests/${other.quests[0]?.id}/complete`);
    expect(res.status).toBe(404);
  });
});
