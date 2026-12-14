import { test, expect } from "@playwright/test";
import { blockFirebase, waitForScrollEnd, waitForStage } from "./helpers/journey.js";

// Round 3b (owner feedback): greetings bigger and wider on the globe; "More"
// only when the card adds something, and the card always readable.
test.beforeEach(async ({ page }) => {
  await blockFirebase(page);
});

// Greetings: bright, spread around the globe, and never off it into space.
const sampleGreetings = async (page) => {
  let span = 0;
  let brightest = 0;
  let furthest = 0;
  for (let i = 0; i < 14; i++) {
    await page.waitForTimeout(300);
    const [s, o, d] = await page.evaluate(() =>
      (document.querySelector(".journey-globe-slot canvas").dataset.greetings || "0,0,0").split(",").map(Number)
    );
    span = Math.max(span, s);
    brightest = Math.max(brightest, o);
    furthest = Math.max(furthest, d);
  }
  return { span, brightest, furthest };
};

test("greetings are bright and spread around the globe, not into space", async ({ page }) => {
  await page.goto("/");
  await page.locator('#journey[data-globe="ready"]').waitFor({ timeout: 30000 });
  const { span, brightest, furthest } = await sampleGreetings(page);
  expect(brightest, "peak opacity").toBeGreaterThanOrEqual(0.95);
  expect(span, "spread as a share of the globe's width").toBeGreaterThanOrEqual(0.85);
  // On the globe or its glowing rim (1.05 radii), never out in space.
  expect(furthest, "furthest word from the centre, in globe radii").toBeLessThanOrEqual(1.05);
});

test("the start-screen globe sits towards the middle, clear of the rail", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout");
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await page.goto("/");
    await page.locator('#journey[data-globe="ready"]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(2200);
    const disc = await page.evaluate(() => {
      const canvas = document.querySelector(".journey-globe-slot canvas");
      const [x, y, r] = canvas.dataset.disc.split(",").map(Number);
      const box = canvas.getBoundingClientRect();
      return { x: box.left + x, r };
    });
    const rail = await page.locator(".journey-rail ol").evaluate((element) => element.getBoundingClientRect().left);
    const passport = await page.locator(".passport").evaluate((element) => element.getBoundingClientRect().right);
    const label = `${size.width}×${size.height}`;
    expect(disc.x + disc.r, `${label}: globe ends before the rail`).toBeLessThanOrEqual(rail - 8);
    expect(disc.x - passport, `${label}: globe beside the passport`).toBeGreaterThan(disc.r * 0.5);
    expect(disc.x / size.width, `${label}: globe towards the middle`).toBeLessThanOrEqual(0.7);
  }
});

const chapterIds = ["chalus", "move", "msc", "singtel", "sap", "ai", "europe"];

test("short panels show the story, not the details", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator(".journey-chapters .journey-chapter__highlights")).toHaveCount(0);
  await expect(page.locator(".journey-chapters .journey-metrics, .journey-chapters .journey-badges, .journey-chapters .journey-stamps")).toHaveCount(0);
});

test("More appears only when the card adds something", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  for (const id of chapterIds) {
    const panel = page.locator(`.journey-chapters .journey-chapter[data-stop-id="${id}"] .journey-chapter__panel`);
    const more = panel.locator(".journey-chapter__more");
    if ((await more.count()) === 0) continue;
    const teaserText = (await panel.innerText()).replace(/\s+/g, " ").length;
    await more.click();
    const card = page.locator(".journey-card");
    await expect(card).toBeVisible();
    const extra = await card.locator(".journey-chapter__highlights li, .journey-metric, .journey-badge, .journey-stamp").count();
    expect(extra, `${id}: card adds details`).toBeGreaterThan(0);
    const cardText = (await card.evaluate((element) => element.textContent)).replace(/\s+/g, " ").length;
    expect(cardText, `${id}: card says more than the panel`).toBeGreaterThan(teaserText);
    await page.keyboard.press("Escape");
  }
  // Chapters with nothing more to show have no More button.
  await expect(page.locator('.journey-chapter[data-stop-id="europe"] .journey-chapter__more')).toHaveCount(0);
});

for (const size of [
  { width: 1366, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]) {
  test(`the card fits the screen and scrolls inside at ${size.width}×${size.height}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop card");
    await page.setViewportSize(size);
    await page.goto("/");
    await waitForStage(page);
    await page.locator(".journey-rail__button").nth(5).click();
    await waitForScrollEnd(page);
    const card = page.locator(".journey-card");
    await page.waitForTimeout(600); // opening animation
    const box = await card.evaluate((element) => element.getBoundingClientRect().toJSON());
    const header = await page.locator(".site-header").evaluate((element) => element.getBoundingClientRect().bottom);
    expect(box.top).toBeGreaterThanOrEqual(header);
    expect(box.bottom).toBeLessThanOrEqual(size.height);
    const scrolls = await card.evaluate((element) => element.scrollHeight > element.clientHeight + 1);
    if (scrolls) {
      await expect(card).toHaveAttribute("data-more-below", "true");
      await card.evaluate((element) => element.scrollTo({ top: element.scrollHeight, behavior: "instant" }));
      await expect(card).not.toHaveAttribute("data-more-below", /.*/);
    }
    // Nothing in the card sits under the floating Feedback button.
    const covered = await page.evaluate(() => {
      const button = document.querySelector(".floating-btn");
      const card = document.querySelector(".journey-card");
      if (!button || !card) return false;
      const a = button.getBoundingClientRect();
      const b = card.getBoundingClientRect();
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    });
    expect(covered).toBe(false);
  });
}

test("the phone card shows every bullet point", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone sheet");
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".journey-rail__button").nth(5).click();
  await waitForScrollEnd(page);
  const bullets = page.locator(".journey-card .journey-chapter__highlights li");
  expect(await bullets.count()).toBeGreaterThanOrEqual(5);
  await expect(bullets.first()).toBeVisible();
});
