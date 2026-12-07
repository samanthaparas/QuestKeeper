// Messages and notes between the DM and a player: sharing a PDF, reacting,
// and the bell that says who reacted. Runs against the local Supabase only.

import { test, expect } from "@playwright/test";
import { PEOPLE } from "../local.js";
import { openBrowserFor } from "./helpers.js";

test.describe.configure({ mode: "serial" });

let dm;
let player;
let tablePath;

// Opens the header's Messages drawer at the list of conversations.
async function openMessages(page) {
  const drawer = page.getByRole("complementary", { name: /Messages/ });
  if (!(await drawer.isVisible())) await page.getByRole("button", { name: /^Messages/ }).click();
  return drawer;
}

test.beforeAll(async ({ browser }) => {
  dm = await openBrowserFor(browser, PEOPLE.dm);
  player = await openBrowserFor(browser, PEOPLE.player);

  await dm.page.goto("/#/dm");
  await dm.page.getByLabel("Table name").fill("E2E Letters");
  await dm.page.getByRole("button", { name: "Create table" }).click();
  await expect(dm.page).toHaveURL(/#\/dm\/tables\//);
  tablePath = new URL(dm.page.url()).hash.replace("#", "").replace("/dm/tables/", "");
  const joinCode = (await dm.page.locator(".table-page__code-value").first().innerText()).trim();

  await player.page.goto("/#/games");
  await player.page.getByLabel("Join code from your DM").fill(joinCode);
  await player.page.getByLabel("Your character").selectOption({ label: "Rowan (Level 3 Fighter)" });
  await player.page.getByRole("button", { name: "Join table" }).click();
  await expect(player.page).toHaveURL(new RegExp(`#/games/${tablePath}`));
  await dm.page.reload();
});

test.afterAll(async () => {
  await dm?.context.close();
  await player?.context.close();
});

test("the DM shares a PDF with everyone, and the player can open it", async () => {
  const drawer = await openMessages(dm.page);
  await drawer.getByRole("button", { name: "+ New message" }).click();
  const which = drawer.getByLabel("Which table?");
  if (await which.isVisible()) await which.selectOption({ label: "E2E Letters" });
  await drawer.getByRole("checkbox", { name: /Everyone at the table/ }).check();
  await drawer.getByRole("button", { name: "Write a message" }).click();
  await drawer.getByLabel("Add a picture or PDF", { exact: true }).setInputFiles({
    name: "Old Clues.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
  });
  await drawer.getByLabel("Your message").fill("Read this before Monday");
  await drawer.getByRole("button", { name: "Send" }).click();
  await expect(drawer.getByRole("link", { name: /Old-Clues\.pdf/ })).toBeVisible();

  const theirs = await openMessages(player.page);
  await theirs.getByRole("button", { name: /Read this before Monday/ }).click();
  const link = theirs.getByRole("link", { name: /Old-Clues\.pdf/ });
  await expect(link).toBeVisible();
  const file = await player.page.request.get(await link.getAttribute("href"));
  expect(file.ok()).toBeTruthy();
});

test("the player reacts, and the DM sees it and gets the bell", async () => {
  const theirs = player.page.getByRole("complementary", { name: /Messages/ });
  await theirs.getByRole("button", { name: "React" }).click();
  await theirs.getByRole("button", { name: "Funny" }).click();

  const drawer = dm.page.getByRole("complementary", { name: /Messages/ });
  await expect(drawer.getByLabel(/Funny: 1, from Rowan/)).toBeVisible();
  await drawer.getByRole("button", { name: "Close messages" }).click();

  await dm.page.getByRole("button", { name: /^Reactions, \d+ new/ }).click();
  await expect(dm.page.getByRole("region", { name: "Reactions to you" })).toContainText("Rowan reacted 😂 to your message");
  await dm.page.keyboard.press("Escape");
});

test("a reaction on the player's journal note rings the player's bell", async () => {
  const page = player.page;
  await page.getByRole("button", { name: "Close messages" }).click();
  await page.getByRole("tab", { name: "📜 Story" }).click();
  await page.getByPlaceholder(/What happened\?/).fill("We found the hidden door!");
  await page.locator("form").filter({ has: page.getByPlaceholder(/What happened\?/) }).locator('button[type="submit"]').click();
  await expect(page.getByText("We found the hidden door!").first()).toBeVisible();

  await dm.page.getByRole("tab", { name: "Story" }).click();
  const note = dm.page.getByRole("listitem").filter({ hasText: "We found the hidden door!" }).last();
  await note.getByRole("button", { name: "React" }).click();
  await note.getByRole("button", { name: "Love" }).click();

  await page.getByRole("button", { name: /^Reactions, \d+ new/ }).click();
  await expect(page.getByRole("region", { name: "Reactions to you" })).toContainText("DM reacted ❤️ to your note");
});
