import { test, expect } from "@playwright/test";
import { blockFirebase, openNavIfCollapsed, waitForScrollEnd } from "./helpers/journey.js";

// Round 3: the start screen is a passport page beside the globe.
test.beforeEach(async ({ page }) => {
  await blockFirebase(page);
});

const ready = async (page) => {
  await page.goto("/");
  await page.locator('#journey[data-globe="ready"]').waitFor({ timeout: 30000 });
  await page.waitForTimeout(2200); // let the globe settle into place
};

// The globe's centre and radius on screen, as the globe reports it.
const globeDisc = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector(".journey-globe-slot canvas");
    const [x, y, r] = (canvas.dataset.disc || "").split(",").map(Number);
    const box = canvas.getBoundingClientRect();
    return { x: box.left + x, y: box.top + y, r };
  });

const rect = (page, selector) => page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().toJSON());

test("the start screen is a passport beside the globe", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout");
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  const passport = page.locator(".passport");
  await expect(passport).toBeVisible();
  await expect(passport).toContainText("Noushabadi");
  await expect(passport).toContainText("Bahman");
  await expect(passport).toContainText("Kuala Lumpur");
  const box = await rect(page, ".passport");
  expect(box.top).toBeGreaterThanOrEqual(64);
  expect(box.bottom).toBeLessThanOrEqual(900);
  const disc = await globeDisc(page);
  expect(disc.r).toBeGreaterThan(100);
  // The globe's centre is clear of the passport, with most of the globe showing.
  expect(disc.x - box.right).toBeGreaterThan(disc.r * 0.5);
});

test("the old hero is gone and the name is the one heading", async ({ page }) => {
  await ready(page);
  await expect(page.locator(".journey-intro .name, .journey-intro .greeting, .journey-intro .headline, .hero-actions")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator(".passport h1")).toHaveText("Bahman Noushabadi");
});

test("Persian puts the passport on the right and the globe on the left", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout");
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.waitForTimeout(2500);
  const box = await rect(page, ".passport");
  expect(box.left + box.width / 2).toBeGreaterThan(720);
  const disc = await globeDisc(page);
  expect(disc.x).toBeLessThan(box.left - disc.r * 0.5);
});

test("phone: globe on top, passport below it with both buttons on the first screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone layout");
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  const box = await rect(page, ".passport");
  const rail = await rect(page, ".journey-rail");
  expect(box.top).toBeGreaterThan(rail.bottom);
  const actions = await rect(page, ".passport__actions");
  expect(actions.bottom).toBeLessThanOrEqual(844);
  const disc = await globeDisc(page);
  expect(disc.y).toBeLessThan(box.top);
});

test("small phone: the whole passport fits in one screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone layout");
  await page.setViewportSize({ width: 320, height: 568 });
  await ready(page);
  const box = await rect(page, ".passport");
  const header = await rect(page, ".site-header");
  expect(box.height).toBeLessThanOrEqual(568 - header.height);
});

test("Get in touch goes to the contact section", async ({ page }) => {
  await ready(page);
  await page.locator(".passport__actions").getByRole("link", { name: /get in touch/i }).click();
  await waitForScrollEnd(page);
  // Compare layout positions: the section slides in with a transform.
  const offset = await page.evaluate(() => {
    let top = 0;
    for (let node = document.getElementById("contact"); node; node = node.offsetParent) top += node.offsetTop;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
    return top - header - scrollY;
  });
  const atBottom = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1);
  // Under the header, unless the page ends first (contact is the last section).
  expect(Math.abs(offset) < 4 || (atBottom && offset > 0)).toBe(true);
});

test("Download CV opens the CV in a new tab", async ({ page }) => {
  await ready(page);
  const link = page.locator(".passport__actions").getByRole("link", { name: /download cv/i });
  await expect(link).toHaveAttribute("href", /^https:\/\//);
  await expect(link).toHaveAttribute("target", "_blank");
});

test("the passport code line holds only the name and job title", async ({ page }) => {
  await ready(page);
  const code = await page.locator(".passport__code").innerText();
  expect(code).toMatch(/^P<<NOUSHABADI<<BAHMAN</);
  expect(code).not.toMatch(/\d/);
});

test("the header is near-opaque", async ({ page }) => {
  await ready(page);
  const alpha = await page.locator(".site-header").evaluate((header) => {
    const match = getComputedStyle(header).backgroundColor.match(/rgba?\(([^)]+)\)/);
    const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return parts.length > 3 ? parts[3] : 1;
  });
  expect(alpha).toBeGreaterThanOrEqual(0.92);
});

test("Start the journey still goes to the first chapter", async ({ page }) => {
  await ready(page);
  await openNavIfCollapsed(page).catch(() => {});
  await page.keyboard.press("Escape");
  await page.locator(".journey-start").click();
  await expect(page.locator("#journey")).toHaveAttribute("data-active-stop", "chalus");
});
