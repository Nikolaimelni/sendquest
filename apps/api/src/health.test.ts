import { afterAll, expect, test } from "vitest";
import { startTestApi } from "./testing.ts";

const api = await startTestApi();
afterAll(() => api.dispose());

test("health checks the database", async () => {
  const res = await api.request("/api/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("unknown api routes get a JSON 404", async () => {
  const res = await api.request("/api/nope");
  expect(res.status).toBe(404);
  expect(await res.json()).toMatchObject({ error: { code: "not_found" } });
});
