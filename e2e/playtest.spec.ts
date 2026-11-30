import { expect, test, type Page } from "@playwright/test";

const KIND = /^(True or false\?|Pick one|Fill in the blank|Think of your answer, then check|Guess what it is)$/;

/** Answers every question of a session (whatever its type) until the score screen, and returns the kinds seen. */
async function playSession(page: Page): Promise<string[]> {
  const kinds: string[] = [];
  for (let i = 0; i < 25; i++) {
    const kindEl = page.getByText(KIND).first();
    await kindEl.waitFor({ timeout: 15_000 });
    const kind = (await kindEl.textContent()) ?? "";
    kinds.push(kind);
    if (kind === "Fill in the blank") {
      await page.getByLabel("Your answer").fill("something");
      await page.getByRole("button", { name: "Check" }).click();
    } else if (kind.startsWith("Think")) {
      await page.getByRole("button", { name: "Show the answer" }).click();
      await page.getByRole("button", { name: "I knew it" }).click();
    } else {
      await page.getByRole("button").filter({ hasNotText: "✕" }).first().click();
    }
    const next = page.getByRole("button", { name: /Next question|See my score/ });
    await expect(next).toBeVisible();
    const last = ((await next.textContent()) ?? "").includes("See my score");
    await next.click();
    if (last) break;
  }
  // Exact match: screens left behind the quiz (kept mounted) also contain "+20 XP bonus" etc.
  await expect(page.getByText(/^\+\d+ XP$/)).toBeVisible();
  return kinds;
}

test("the tabs open and Today shows the brain and the daily challenge", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Recall", { exact: true })).toBeVisible();
  await expect(page.getByText(/brain charge/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Daily challenge/ })).toBeVisible();
  for (const tab of ["Subjects", "Progress", "Today"]) {
    await page.getByRole("tab", { name: new RegExp(tab) }).or(page.getByRole("link", { name: new RegExp(tab) })).first().click();
  }
  await expect(page.getByText(/brain charge/)).toBeVisible();
});

test("a general-knowledge round plays to the end and fills the brain", async ({ page }) => {
  await page.goto("/subjects");
  await page.getByRole("button", { name: /^General knowledge:/ }).click();
  await page.getByRole("button", { name: /^Space/ }).click();
  const kinds = await playSession(page);
  expect(kinds.length).toBe(5);
  // Back to Today through the app, like a player (a page reload could race the save on a slow machine).
  await page.getByRole("button", { name: "Choose another topic" }).click();
  await page.getByRole("button", { name: "‹ Subjects" }).click(); // the topic list has no tab bar
  await page.getByRole("tab", { name: /Today/ }).or(page.getByRole("link", { name: /Today/ })).first().click();
  // Today's brain: more than 0 XP after the round (right answers give 10, wrong ones 2).
  await expect(page.getByText(/^[1-9]\d* \/ 50 XP$/)).toBeVisible();
});

test("the daily challenge gives its bonus once and says it's done", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Daily challenge/ }).click();
  await playSession(page);
  await expect(page.getByText(/Daily challenge done/)).toBeVisible();
  await page.getByRole("button", { name: "Back home" }).click();
  await expect(page.getByText(/Done today: \d+\/\d+/)).toBeVisible();
});

test("shuffle mixes subjects and offers another mix", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Shuffle/ }).click();
  await playSession(page);
  await expect(page.getByRole("button", { name: "Shuffle again" })).toBeVisible();
});

test("the facts feed shows a first card", async ({ page }) => {
  await page.goto("/discover");
  await expect(page.getByText("Did you know?").first()).toBeVisible({ timeout: 30_000 });
});
