import { test, expect } from "@playwright/test";
import {
  blockFirebase,
  centreChapter,
  inMiddle,
  middleChapterIndex,
  openNavIfCollapsed,
  waitForScrollEnd,
  waitForStage,
} from "./helpers/journey.js";

// Round 2: one source of truth for the current chapter (findings 2.1–2.7).
test.beforeEach(async ({ page }) => {
  await blockFirebase(page);
});

const activeIndex = async (page) => Number(await page.locator("#journey").getAttribute("data-active-index"));
const activeStop = (page) => page.locator("#journey").getAttribute("data-active-stop");

const start = async (page) => {
  await page.goto("/");
  await waitForStage(page);
  await page.mouse.move(40, 300);
};

test("fast scroll up and down settles on the right chapter", async ({ page }) => {
  await start(page);
  for (let i = 0; i < 18; i++) await page.mouse.wheel(0, 300);
  await waitForScrollEnd(page);
  await page.waitForTimeout(300);
  expect(await activeIndex(page)).toBe(await middleChapterIndex(page));

  for (let i = 0; i < 60; i++) await page.mouse.wheel(0, -300);
  await waitForScrollEnd(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await activeIndex(page)).toBe(0);
});

test("wheel during a jump cancels it", async ({ page }) => {
  await start(page);
  // A spot on the page itself, away from the rail and from where the card opens.
  const rail = await page.locator(".journey-rail").boundingBox();
  const spot = rail.width > rail.height ? { x: 20, y: rail.y + rail.height + 15 } : { x: 20, y: 300 };
  // Where the trip to chapter 7 would end, and where it really ends.
  const destination = await page.evaluate(() => {
    const item = document.querySelectorAll("#journey .journey-chapter")[7];
    const rect = item.getBoundingClientRect();
    window.__tripEnded = null;
    const section = document.getElementById("journey");
    new MutationObserver(() => {
      if (window.__tripEnded === null && section.dataset.travelling === undefined && window.__tripStarted) {
        window.__tripEnded = scrollY;
      }
      if (section.dataset.travelling) window.__tripStarted = true;
    }).observe(section, { attributes: true, attributeFilter: ["data-travelling"] });
    return scrollY + rect.top + Math.min(rect.height, innerHeight) / 2 - innerHeight / 2;
  });

  // Click chapter 7, and 80 ms later the visitor turns the wheel on the page.
  // (Fired inside the page so it lands mid-trip however busy the machine is.)
  await page.evaluate(async (point) => {
    document.querySelectorAll(".journey-rail__button")[7].click();
    await new Promise((resolve) => setTimeout(resolve, 80));
    const target = document.elementFromPoint(point.x, point.y) || document.body;
    target.dispatchEvent(new WheelEvent("wheel", { deltaY: -120, bubbles: true, clientX: point.x, clientY: point.y }));
  }, spot);
  await page.mouse.move(spot.x, spot.y);
  for (let i = 0; i < 2; i++) await page.mouse.wheel(0, -120);
  await waitForScrollEnd(page);
  await page.waitForTimeout(300);

  // The trip ended where the visitor took over, well short of chapter 7 …
  const ended = await page.evaluate(() => window.__tripEnded);
  expect(ended).not.toBeNull();
  expect(ended).toBeLessThan(destination - 300);
  // … and the rail shows the chapter that is actually on screen.
  expect(await activeIndex(page)).toBe(await middleChapterIndex(page));
});

test("Lite view keeps the chapter", async ({ page }) => {
  await start(page);
  await centreChapter(page, "singtel");
  await expect.poll(() => activeStop(page)).toBe("singtel");

  await openNavIfCollapsed(page);
  await page.locator(".journey-lite-toggle").click();
  await expect(page.locator(".journey--lite")).toBeVisible();
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="singtel"]')).toBe(true);

  await openNavIfCollapsed(page);
  await page.locator(".journey-lite-toggle").click();
  await waitForStage(page);
  await expect.poll(() => activeStop(page)).toBe("singtel");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="singtel"]')).toBe(true);
});

test("reload keeps the chapter", async ({ page }) => {
  await start(page);
  await centreChapter(page, "ai");
  await expect.poll(() => activeStop(page)).toBe("ai");
  await page.waitForTimeout(300);
  await page.reload();
  await waitForStage(page);
  await expect.poll(() => activeStop(page), { timeout: 5000 }).toBe("ai");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="ai"]')).toBe(true);
  await expect(page.locator("#journey")).not.toHaveAttribute("data-card-open", /.*/);
});

test("resize and rotation keep the chapter", async ({ page }) => {
  await start(page);
  const size = page.viewportSize();
  await page.locator(".journey-rail__button").nth(5).click();
  await waitForScrollEnd(page);
  await expect.poll(() => activeStop(page)).toBe("sap");

  await page.setViewportSize({ width: size.height, height: size.width });
  await page.waitForTimeout(600);
  await waitForScrollEnd(page);
  await page.setViewportSize(size);
  await page.waitForTimeout(600);
  await waitForScrollEnd(page);

  await expect.poll(() => activeStop(page)).toBe("sap");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="sap"]')).toBe(true);
  const aboutInView = await page.evaluate(() => document.getElementById("about").getBoundingClientRect().top < innerHeight);
  expect(aboutInView).toBe(false);
});

test("scrolling inside the card stays in the card", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "phone sheet is covered in round 4");
  await page.setViewportSize({ width: 1366, height: 768 });
  await start(page);
  await page.locator(".journey-rail__button").nth(5).click();
  await waitForScrollEnd(page);
  const before = await page.evaluate(() => scrollY);
  const box = await page.locator(".journey-card").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 200);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  expect(await page.locator(".journey-card").evaluate((card) => card.scrollTop)).toBeGreaterThan(0);
  expect(await activeStop(page)).toBe("sap");
});

test("nav Journey goes to the top, one active link", async ({ page }) => {
  await start(page);
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#contact"]').click();
  await waitForScrollEnd(page);
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#journey"]').click();
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 6000 }).toBe(0);
  await waitForScrollEnd(page);
  await expect(page.locator('.site-nav [aria-current="true"]')).toHaveCount(1);
  await expect(page.locator('.site-nav a[href="#journey"]')).toHaveAttribute("aria-current", "true");
  expect(await activeIndex(page)).toBe(0);
});

test("jumping straight to the top from deep in the Journey shows the first chapter", async ({ page }) => {
  await start(page);
  await centreChapter(page, "ai");
  await expect.poll(() => activeStop(page)).toBe("ai");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
  expect(await activeIndex(page)).toBe(0);
});

test("reload after using the header link keeps the chapter", async ({ page }) => {
  await start(page);
  await page.locator(".site-header__brand").click();
  await waitForScrollEnd(page);
  expect(page.url()).toContain("#journey");
  await page.locator(".journey-rail__button").nth(7).click();
  await waitForScrollEnd(page);
  await page.keyboard.press("Escape");
  await expect.poll(() => activeStop(page)).toBe("europe");
  await page.reload();
  await waitForStage(page);
  await waitForScrollEnd(page);
  await expect.poll(() => activeStop(page), { timeout: 5000 }).toBe("europe");
  await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="europe"]')).toBe(true);
});

test("turning a phone keeps the chapter", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await page.locator(".journey-rail__button").nth(5).click();
  await waitForScrollEnd(page);
  await expect.poll(() => activeStop(page)).toBe("sap");
  for (const size of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(700);
    await waitForScrollEnd(page);
    await expect.poll(() => activeStop(page), { message: `at ${size.width}×${size.height}` }).toBe("sap");
    await expect.poll(() => inMiddle(page, '#journey .journey-chapter[data-stop-id="sap"]'), { message: `in view at ${size.width}×${size.height}` }).toBe(true);
  }
});
