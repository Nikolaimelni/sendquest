import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { startTestApi } from "../testing.ts";

const api = await startTestApi({ CREATE_LIMITER: 2 });
afterAll(() => api.dispose());

const payload = () => ({
  fromName: "Max",
  toName: "Lena",
  brief: "",
  sequential: false,
  quests: [
    {
      id: randomUUID(),
      category: "gift",
      title: "Wrap the present",
      note: "",
      placeName: "Home",
      lng: 2.35,
      lat: 48.85,
      reward: 1,
      rewardKind: "hearts",
      checkIn: false,
    },
  ],
});

const post = (ip: string) =>
  api.request("/api/packs", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify(payload()),
  });

test("creating packs is throttled per client", async () => {
  const statuses = [];
  for (let i = 0; i < 3; i++) {
    statuses.push((await post("203.0.113.1")).status);
  }
  expect(statuses).toEqual([201, 201, 429]);
});

test("each visitor gets their own budget", async () => {
  await post("203.0.113.7");
  await post("203.0.113.7");
  expect((await post("203.0.113.7")).status).toBe(429);
  expect((await post("198.51.100.20")).status).toBe(201);
});

test("a body far larger than any pack is refused before parsing", async () => {
  const res = await api.request("/api/packs", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.9" },
    body: JSON.stringify({ ...payload(), brief: "x".repeat(200_000) }),
  });
  expect(res.status).toBe(413);
  expect(await res.json()).toMatchObject({ error: { code: "payload_too_large" } });
});
