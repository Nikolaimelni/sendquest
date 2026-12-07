import { type APIRequestContext, expect, test } from "@playwright/test";

const coffee = { lng: 13.4316, lat: 52.5022 };

const quest = (title: string, extra: object = {}) => ({
  id: crypto.randomUUID(),
  category: "food",
  title,
  note: "",
  placeName: "",
  ...coffee,
  reward: 1,
  rewardKind: "hearts",
  checkIn: false,
  ...extra,
});

async function createPack(request: APIRequestContext, overrides: object) {
  const pack = { fromName: "Max", toName: "Lena", brief: "", sequential: false, ...overrides };
  const res = await request.post("/api/packs", { data: pack });
  expect(res.status()).toBe(201);
  const { id, editToken } = await res.json();
  return { id: id as string, editToken: editToken as string, pack };
}

test("a save from a stale tab is refused, not silently merged", async ({ page, request }) => {
  const { id, editToken, pack } = await createPack(request, { quests: [quest("Grab a coffee")] });
  await page.goto(`/edit/${id}#${editToken}`);
  await expect(page.getByLabel("Message for them")).toBeVisible();

  const { updatedAt } = await (await request.get(`/api/packs/${id}`)).json();
  const other = await request.put(`/api/packs/${id}`, {
    data: { ...pack, brief: "Saved in the other tab" },
    headers: { authorization: `Bearer ${editToken}`, "if-match": `"${updatedAt}"` },
  });
  expect(other.status()).toBe(200);

  await page.getByLabel("Message for them").fill("Saved in this tab");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/Someone saved this pack in another tab/)).toBeVisible();
  const stored = await (await request.get(`/api/packs/${id}`)).json();
  expect(stored.brief).toBe("Saved in the other tab");
});

test("an edit link with the wrong token opens nothing", async ({ page, request }) => {
  const { id } = await createPack(request, { quests: [quest("Grab a coffee")] });
  await page.goto(`/edit/${id}#${"x".repeat(43)}`);
  await expect(page.getByText("This edit link is not valid.", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Message for them")).toHaveCount(0);
  await page.goto(`/edit/${id}`);
  await expect(page.getByText("This edit link is not valid.", { exact: false })).toBeVisible();
});

test("in a sequential pack the next quest opens after the first", async ({ page, request }) => {
  const { id } = await createPack(request, {
    sequential: true,
    quests: [quest("Grab a coffee"), quest("Buy flowers", { lng: 13.4416 })],
  });
  await page.goto(`/play/${id}`);
  const complete = page.getByRole("button", { name: /Quest complete/ });

  await page.getByRole("button", { name: "Buy flowers" }).first().click();
  await expect(page.getByText("Finish the earlier quests first")).toBeVisible();
  await expect(complete).toBeDisabled();

  await page.getByRole("button", { name: "Grab a coffee" }).first().click();
  await complete.click();
  await expect(page.getByRole("status").getByText("Quest passed!")).toBeVisible();

  await page.getByRole("button", { name: "Buy flowers" }).first().click();
  await expect(page.getByText("Finish the earlier quests first")).toHaveCount(0);
  await expect(complete).toBeEnabled();
});

test("a check-in quest only completes on site", async ({ page, context, request }) => {
  const { id } = await createPack(request, { quests: [quest("Grab a coffee", { checkIn: true })] });
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 52.52, longitude: 13.405 });
  await page.goto(`/play/${id}`);
  await page.getByRole("button", { name: "Grab a coffee" }).first().click();
  const complete = page.getByRole("button", { name: /Quest complete/ });

  await complete.click();
  await expect(page.getByText(/Get closer to check in|Allow location to finish it/)).toBeVisible();
  await complete.click();
  await expect(page.getByText(/Get closer to check in/)).toBeVisible();

  await context.setGeolocation({ latitude: coffee.lat, longitude: coffee.lng });
  await expect(async () => {
    await complete.click();
    await expect(page.getByRole("status").getByText("Quest passed!")).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
});
