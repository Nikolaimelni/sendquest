import { expect, test } from "@playwright/test";

test("a creator sends a quest and the player completes it", async ({ page }) => {
  await page.goto("/new");
  await page.getByLabel("Your name").fill("Max");
  await page.getByLabel("Their name").fill("Lena");
  await page.getByLabel("Message for them").fill("Saturday is yours. Have fun.");
  await page.getByRole("button", { name: "Add quest" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Get her coffee");
  await page.getByLabel("What to do").fill("Cheese raf, medium, oat milk.");
  await page.getByLabel("Place name").fill("Bonanza Coffee");
  // The radio itself is visually hidden; players click the heart drawn in its label.
  await page
    .locator("label")
    .filter({ has: page.getByRole("radio", { name: "3 hearts" }) })
    .click();
  await page.getByRole("button", { name: "Add quest" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Buy caviar");
  await page
    .locator("label")
    .filter({ has: page.getByRole("radio", { name: "Cash" }) })
    .click();
  await page.getByRole("listitem").getByRole("button", { name: "Get her coffee" }).click();
  await expect(page.getByRole("radio", { name: "Hearts", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Save and get links" }).click();

  const playLink = page.getByRole("textbox", { name: "Link for Lena" });
  await expect(playLink).toBeVisible();
  const editLink = await page.getByRole("textbox", { name: "Your edit link" }).inputValue();
  expect(editLink).toMatch(/\/edit\/[\w-]{11}#[\w-]{32}$/);

  await page.goto(await playLink.inputValue());
  await expect(page.getByRole("heading", { name: "All quests" })).toBeVisible();
  await page.getByRole("button", { name: "Get her coffee" }).first().click();
  await expect(page.getByRole("heading", { name: "Get her coffee" })).toBeVisible();
  await expect(page.getByText("Max will appreciate this")).toBeVisible();

  await page.getByRole("button", { name: /Quest complete/ }).click();
  await expect(page.getByRole("status").getByText("Quest passed!")).toBeVisible();
  const counter = page.getByRole("status", { name: "Progress" });
  await expect(counter).toContainText("3 hearts");
  await expect(counter).toContainText("€0");
});

test("an unknown pack shows a friendly error", async ({ page }) => {
  await page.goto("/play/AAAAAAAAAAA");
  await expect(page.getByText("This quest pack does not exist.")).toBeVisible();
  await page.goto("/play/AAAAAAAAAA");
  await expect(page.getByText("This quest pack does not exist.")).toBeVisible();
  await page.goto("/no/such/page");
  await expect(page.getByText("This page does not exist.")).toBeVisible();
});

test("on a phone the player can find themselves and filter quests", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const quest = (title: string, category: string) => ({
    id: crypto.randomUUID(),
    category,
    title,
    note: "",
    placeName: "",
    lng: 13.4316,
    lat: 52.5022,
    reward: 1,
    rewardKind: "hearts",
    checkIn: false,
  });
  const res = await request.post("/api/packs", {
    data: {
      fromName: "Max",
      toName: "Lena",
      brief: "",
      sequential: false,
      quests: [quest("Get her coffee", "food"), quest("Morning run", "fitness")],
    },
  });
  expect(res.status()).toBe(201);
  const { id } = await res.json();

  await page.goto(`/play/${id}`);
  await expect(page.getByRole("button", { name: "My location" })).toBeVisible();
  await page.getByRole("button", { name: "Category" }).click();
  await page.getByRole("button", { name: "Fitness" }).click();
  await expect(page.getByRole("button", { name: "Morning run" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Get her coffee" })).toHaveCount(0);
});

test("the creator edits a pack, then deletes it", async ({ page, request }) => {
  const res = await request.post("/api/packs", {
    data: {
      fromName: "Max",
      toName: "Lena",
      brief: "",
      sequential: false,
      quests: [
        {
          id: crypto.randomUUID(),
          category: "food",
          title: "Grab a coffee",
          note: "",
          placeName: "",
          lng: 13.4316,
          lat: 52.5022,
          reward: 1,
          rewardKind: "hearts",
          checkIn: false,
        },
      ],
    },
  });
  const { id, editToken } = await res.json();

  await page.goto(`/edit/${id}#${editToken}`);
  await page.getByLabel("Message for them").fill("See you at noon.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByLabel("Message for them").fill("See you at one.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Send this link" }).click();
  await page.getByRole("button", { name: "Delete this pack" }).click();
  await page.getByRole("button", { name: /Delete for good/ }).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await request.get(`/api/packs/${id}`)).status()).toBe(404);
});
