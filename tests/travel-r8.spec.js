import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { blockFirebase, nextFrames, openChapter, openNavIfCollapsed, scrollToSection, waitForScrollEnd, waitForStage } from "./helpers/journey.js";

// Round 8: the whole page on every screen, keyboard and accessibility
// (findings 5.1, 6.1–6.5, 7.3, 7.6 and Review Focus 5).

const boxes = (page, selectors) =>
  page.evaluate(
    (list) =>
      list
        .map((selector) => {
          const element = document.querySelector(selector);
          if (!element) return null;
          const style = getComputedStyle(element);
          if (style.display === "none" || style.visibility === "hidden") return null;
          const r = element.getBoundingClientRect();
          return r.width && r.height ? { selector, left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
        })
        .filter(Boolean),
    selectors
  );

const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;

const inViewport = (page, locator) =>
  locator.evaluate((element) => {
    const r = element.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  });

test("5.1 landscape phone: header, rail and card controls never collide", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone");
  await page.setViewportSize({ width: 844, height: 390 });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const controls = [".site-header__brand", ".site-header__toggle", ".journey-lite-toggle", ".lang-switcher-select", ".journey-rail ol"];
  const check = async () => {
    const list = await boxes(page, [...controls, ".journey-card__close"]);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) expect(overlap(list[i], list[j]), `${list[i].selector} × ${list[j].selector}`).toBe(false);
    // The brand is never cut off.
    const brand = page.locator(".site-header__brand");
    expect(await brand.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  };
  await check();
  await openChapter(page, 5);
  await check();
});

test("5.1 short laptop: the passport card fits the first screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "laptop");
  await page.setViewportSize({ width: 1366, height: 768 });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const card = await page.locator(".passport").first().boundingBox();
  expect(card.y + card.height).toBeLessThanOrEqual(768);
});

test("6.1 Escape returns focus to a control you can see", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  // Open a card from a chapter's own More button, then scroll away from it.
  await openChapter(page, 5);
  await page.keyboard.press("Escape");
  await expect(page.locator("#journey")).not.toHaveAttribute("data-card-open", /.*/);
  const focused = page.locator(":focus");
  await expect(focused).toHaveCount(1);
  expect(await inViewport(page, focused)).toBe(true);
});

test("6.2 Tab after Start the journey reaches the chapter on screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".journey-start").focus();
  await page.keyboard.press("Enter");
  await waitForScrollEnd(page);
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  expect(await inViewport(page, focused)).toBe(true);
  const scrollBefore = await page.evaluate(() => scrollY);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  // Enter never sends the visitor back to the start.
  expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(scrollBefore - 2);
});

test("6.3 Tab out of an open card does not jump the page", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 4);
  await waitForScrollEnd(page);
  const before = await page.evaluate(() => scrollY);
  const focusable = await page.locator(".journey-card a, .journey-card button").count();
  for (let i = 0; i < focusable + 1; i++) await page.keyboard.press("Tab");
  await nextFrames(page, 4);
  const after = await page.evaluate(() => scrollY);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(innerHeightTolerance);
  expect(await inViewport(page, page.locator(":focus"))).toBe(true);
});
const innerHeightTolerance = 2;

test("6.4 arrow and number keys work whenever the Journey is on screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("3");
  await expect(page.locator("#journey")).toHaveAttribute("data-active-index", "3", { timeout: 6000 });
  // Not while typing in a form or a dialog is open.
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("open-feedback")));
  await page.locator(".feedback-dialog input").first().focus();
  await page.keyboard.press("5");
  await page.waitForTimeout(400);
  await expect(page.locator("#journey")).toHaveAttribute("data-active-index", "3");
});

test("6.5 main wraps the page content and the skip link lands in it", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const inMain = await page.evaluate(() => ["journey", "passport", "contact"].every((id) => document.getElementById(id)?.closest("main")));
  expect(inMain).toBe(true);
  const target = await page.locator(".skip-link, a[href='#main-content']").first().getAttribute("href");
  const landsInMain = await page.evaluate((hash) => Boolean(document.querySelector(hash)?.closest("main")), target);
  expect(landsInMain).toBe(true);
});

for (const width of [320, 390]) {
  test(`7.3 no sideways scrolling at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phone");
    await page.setViewportSize({ width, height: 740 });
    await blockFirebase(page);
    await page.goto("/");
    await waitForStage(page);
    for (const id of ["journey", "passport", "projects", "contact"]) {
      if (id !== "journey") await scrollToSection(page, id);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, id).toBeLessThanOrEqual(width);
    }
  });
}

test("7.6 the language menu says Español", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openNavIfCollapsed(page);
  const options = await page.locator(".lang-switcher-select option").allTextContents();
  expect(options.join("|")).toContain("Español");
  expect(options.join("|")).not.toMatch(/Espanol/);
});

test("Review 5: reduced motion shows Lite view with every document", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await blockFirebase(page);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await expect(page.locator("#journey")).toHaveClass(/journey--lite/);
  await expect(page.locator(".journey-globe")).toHaveCount(0);
  for (const selector of [".passport", "#passport .passport-page", "#projects .board", "#contact.gate"]) {
    await expect(page.locator(selector).first(), selector).toBeVisible();
  }
});

for (const locale of ["en", "fa"]) {
  test(`axe: no violations on any section (${locale})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "one pass per language");
    await blockFirebase(page);
    await page.goto("/");
    await waitForStage(page);
    if (locale === "fa") await page.locator(".site-header select").first().selectOption("fa");
    const failures = [];
    for (const id of ["journey", "passport", "projects", "contact"]) {
      if (id !== "journey") await scrollToSection(page, id);
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      results.violations.forEach((v) => failures.push(`${id}: ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`));
    }
    expect([...new Set(failures)]).toEqual([]);
  });
}

test("7.3 no sideways scrolling at 320px even with the system fallback fonts", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone");
  await page.setViewportSize({ width: 320, height: 740 });
  await blockFirebase(page);
  // Without the web fonts (slow network, or a test machine without them)
  // the system fonts are wider: seen on CI as a 322px-wide page.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  await page.goto("/");
  await waitForStage(page);
  await nextFrames(page, 4);
  for (const id of ["journey", "passport", "projects", "contact"]) {
    if (id !== "journey") await scrollToSection(page, id);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(320);
  }
});
