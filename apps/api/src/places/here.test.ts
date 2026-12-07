import { afterAll, expect, test } from "vitest";
import { app } from "../app.ts";
import { startTestApi } from "../testing.ts";

const api = await startTestApi();
afterAll(() => api.dispose());

const withCf = (cf: Record<string, unknown>) =>
  app.request(Object.assign(new Request("http://localhost/api/here"), { cf }), undefined, api.env);

test("opens on the visitor's city from Cloudflare's IP lookup", async () => {
  const res = await withCf({ latitude: "52.22977", longitude: "21.01178", city: "Warsaw" });
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("private, no-store");
  expect(await res.json()).toEqual({ center: { lng: 21.01178, lat: 52.22977 }, zoom: 11 });
});

test("zooms out when only the region is known", async () => {
  const res = await withCf({ latitude: "51.2", longitude: "10.4" });
  expect(((await res.json()) as { zoom: number }).zoom).toBe(6);
});

test("answers 204 when the request carries no location", async () => {
  expect((await api.request("/api/here")).status).toBe(204);
  expect((await withCf({ latitude: "", longitude: "" })).status).toBe(204);
});
