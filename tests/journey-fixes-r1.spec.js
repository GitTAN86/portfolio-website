import { test, expect } from "@playwright/test";
import { blockFirebase, nextFrames, openChapter, overlapWith, scrollToSection, waitForStage } from "./helpers/journey.js";

// Round 1: the Journey ends where About begins (findings 1.1, 1.2, 1.3).
const LAYERS = ".journey-globe-slot canvas, .journey-rail, .journey-card";

test.beforeEach(async ({ page }) => {
  await blockFirebase(page);
});

const expectNoOverlapAtAbout = async (page) => {
  await scrollToSection(page, "about");
  // Let any reveal settle, then check a few positions just past the Journey.
  await page.waitForTimeout(400);
  for (const step of [0, 120, 180]) {
    await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: "instant" }), step);
    await nextFrames(page, 3);
    expect(await overlapWith(page, LAYERS, "passport"), `overlap after scrolling ${step}px more`).toBe(0);
  }
};

test("globe and rail never reach into About", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await expectNoOverlapAtAbout(page);
});

test("globe and rail never reach into About on a large screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop size only");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await waitForStage(page);
  await expectNoOverlapAtAbout(page);
});

test("globe and rail never reach into About in Persian", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu is in the phone menu");
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expectNoOverlapAtAbout(page);
});

test("an open card never reaches into About", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 6);
  await expectNoOverlapAtAbout(page);
});

test("leaving the Journey closes the card", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 6);
  for (let i = 0; i < 80; i++) {
    const done = await page.evaluate(() => document.getElementById("about").getBoundingClientRect().top < innerHeight / 3);
    if (done) break;
    await page.evaluate(() => window.scrollBy({ top: 120, behavior: "instant" }));
    await nextFrames(page, 2);
  }
  await expect(page.locator("#journey")).not.toHaveAttribute("data-card-open", /.*/);
  await expect(page.locator(".journey-hud")).toHaveAttribute("inert", /.*/);
});

test("Journey controls are not clickable from About", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await scrollToSection(page, "about");
  await page.waitForTimeout(400);
  await expect(page.locator(".journey-hud")).toHaveAttribute("inert", /.*/);
  const reachable = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".journey-rail__button")).filter((button) => {
      const r = button.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      return button.contains(document.elementFromPoint(x, y));
    }).length
  );
  expect(reachable).toBe(0);
});

test("the brand link closes the card and shows the hero actions", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 5);
  await page.locator(".site-header__brand").click();
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 10000 }).toBe(0);
  await page.waitForTimeout(300);
  await expect(page.locator("#journey")).not.toHaveAttribute("data-card-open", /.*/);
  await expect(page.locator("#journey")).toHaveAttribute("data-active-stop", "intro");
  const covered = await page.evaluate(() => {
    const link = document.querySelector(".passport__actions .passport__btn--primary") || document.querySelector(".passport__actions .passport__btn");
    const r = link.getBoundingClientRect();
    return !link.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  expect(covered).toBe(false);
});
