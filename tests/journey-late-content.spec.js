import { test, expect } from "@playwright/test";
import { openNavIfCollapsed, serveLateCms, waitForScrollEnd, inMiddle } from "./helpers/journey.js";

// The real content can arrive a second or two after the page appears (slow
// networks, and always in `npm run dev`). A trip under way must still finish.
const activeStop = (page) => page.locator("#journey").getAttribute("data-active-stop");

test("a trip finishes when the content arrives mid-way", async ({ page }) => {
  await serveLateCms(page, 700);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.locator(".journey-rail__button").nth(5).click();
  await page.waitForTimeout(2500);
  await waitForScrollEnd(page);
  expect(await activeStop(page)).toBe("sap");
  await expect(page.locator("#journey")).toHaveAttribute("data-card-open", "true");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="sap"]')).toBe(true);
});

test("going home mid-trip reaches the top even when content arrives", async ({ page }) => {
  await serveLateCms(page, 900);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.locator(".journey-rail__button").nth(5).click();
  await page.waitForTimeout(250);
  await page.locator(".site-header__brand").click();
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 8000 }).toBe(0);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => Math.round(scrollY))).toBe(0);
  expect(await activeStop(page)).toBe("intro");
});

// What a page re-measure does (GSAP ScrollTrigger refresh, content loading):
// it sets the scroll position directly, which cancels a smooth scroll.
const interruptScroll = (page) => page.evaluate(() => window.scrollTo(0, window.scrollY));

test("a trip interrupted by the page resumes and arrives", async ({ page }) => {
  await serveLateCms(page, 60000);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.locator(".journey-rail__button").nth(5).click();
  await page.locator("#journey[data-travelling]").waitFor();
  await page.waitForTimeout(150);
  await interruptScroll(page);
  await page.waitForTimeout(2500);
  await waitForScrollEnd(page);
  expect(await activeStop(page)).toBe("sap");
  await expect(page.locator("#journey")).toHaveAttribute("data-card-open", "true");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="sap"]')).toBe(true);
});

test("going home, interrupted by the page, still reaches the top", async ({ page }) => {
  await serveLateCms(page, 60000);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.locator(".journey-rail__button").nth(6).click();
  await waitForScrollEnd(page);
  await page.locator(".site-header__brand").click();
  await page.waitForTimeout(150);
  await interruptScroll(page);
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 8000 }).toBe(0);
  expect(await activeStop(page)).toBe("intro");
});

test("a menu link lands on its section even when content arrives mid-scroll", async ({ page }) => {
  await serveLateCms(page, 400);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#about"]').click();
  await page.waitForTimeout(2500);
  await waitForScrollEnd(page);
  const header = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")));
  await expect
    .poll(() => page.locator("#about").evaluate((element) => Math.round(element.getBoundingClientRect().top)))
    .toBeLessThanOrEqual(Math.round(header) + 4);
  await expect(page.locator('.site-nav a[href="#about"]')).toHaveAttribute("aria-current", "true");
});

test("interrupting a menu scroll by a mid-way re-measure still lands", async ({ page }) => {
  await serveLateCms(page, 60000);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#projects"]').click();
  await page.waitForTimeout(300);
  await interruptScroll(page);
  await page.waitForTimeout(2500);
  await waitForScrollEnd(page);
  await expect.poll(() => page.locator("#projects").evaluate((element) => Math.round(element.getBoundingClientRect().top)), { timeout: 6000 }).toBeLessThanOrEqual(80);
});
