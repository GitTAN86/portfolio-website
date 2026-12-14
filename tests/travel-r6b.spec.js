import { test, expect } from "@playwright/test";
import { blockFirebase, nextFrames, openNavIfCollapsed, scrollToSection, waitForScrollEnd, waitForStage } from "./helpers/journey.js";

// Round 6b: the modern look, and About + Skills as one pinned passport whose
// pages turn as the visitor scrolls (never scroll-jacked).
test.beforeEach(async ({ page }) => {
  await blockFirebase(page);
});

const spread = async (page) => Number(await page.locator("#passport").getAttribute("data-spread"));

// Scroll so the passport's turning range is at `turns` (0 = first spread).
const scrollToTurn = async (page, turns) => {
  await page.evaluate((t) => {
    const book = document.getElementById("passport");
    let top = 0;
    for (let node = book; node; node = node.offsetParent) top += node.offsetTop;
    const stage = book.querySelector(".passport-book__stage").offsetHeight;
    window.scrollTo({ top: top + stage * (0.25 + t), behavior: "instant" });
  }, turns);
  await nextFrames(page, 4);
};

const bookTop = (page) => page.locator(".passport-book__book").evaluate((element) => Math.round(element.getBoundingClientRect().top));

test("scrolling turns the passport pages, both ways", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  const last = await page.locator("#passport").evaluate((element) => Number(element.dataset.units) - 1);
  expect(last).toBeGreaterThanOrEqual(1);
  await scrollToTurn(page, 0);
  expect(await spread(page)).toBe(0);
  await scrollToTurn(page, last);
  expect(await spread(page)).toBe(last);
  await scrollToTurn(page, 0);
  expect(await spread(page)).toBe(0);
});

test("the passport stays pinned while it turns, then the page carries on", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  const last = await page.locator("#passport").evaluate((element) => Number(element.dataset.units) - 1);
  await scrollToTurn(page, 0);
  const pinned = await bookTop(page);
  await scrollToTurn(page, last / 2);
  expect(Math.abs((await bookTop(page)) - pinned)).toBeLessThanOrEqual(2);
  await scrollToTurn(page, last);
  expect(Math.abs((await bookTop(page)) - pinned)).toBeLessThanOrEqual(2);
  await scrollToSection(page, "projects");
  const projectsTop = await page.locator("#projects").evaluate((element) => element.getBoundingClientRect().top);
  expect(projectsTop).toBeLessThan(await page.evaluate(() => innerHeight));
});

test("menu links land on their passport pages", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#about"]').click();
  await waitForScrollEnd(page);
  expect(await spread(page)).toBe(0);
  await expect(page.locator('.site-nav a[href="#about"]')).toHaveAttribute("aria-current", "true");
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#skills"]').click();
  await waitForScrollEnd(page);
  const skillsUnit = await page.locator("#passport").evaluate((element) => Number(element.dataset.skillsUnit));
  expect(await spread(page)).toBe(skillsUnit);
  await expect(page.locator('.site-nav a[href="#skills"]')).toHaveAttribute("aria-current", "true");
});

test("wide screens turn spreads of two pages, phones single pages", async ({ page }, testInfo) => {
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const pages = await page.locator("#passport .passport-book__book .passport-page").count();
  const units = Number(await page.locator("#passport").getAttribute("data-units"));
  expect(units).toBe(testInfo.project.name === "mobile" ? pages : Math.ceil(pages / 2));
});

test("reduced motion stacks the pages without pinning or turning", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#passport").waitFor();
  await expect(page.locator("#passport")).not.toHaveAttribute("data-pinned", /.*/);
  const pages = page.locator("#passport .passport-book__book .passport-page");
  const count = await pages.count();
  expect(count).toBeGreaterThanOrEqual(4);
  for (let i = 0; i < count; i++) {
    const turned = await pages.nth(i).evaluate((element) => getComputedStyle(element).transform);
    expect(["none", "matrix(1, 0, 0, 1, 0, 0)"], `page ${i}`).toContain(turned);
    await expect(pages.nth(i)).toBeVisible();
  }
});

test("the passport's sheen follows the pointer", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "pointer");
  await page.goto("/");
  await waitForStage(page);
  const card = page.locator(".passport").first();
  const box = await card.boundingBox();
  const sheen = () => card.evaluate((element) => element.style.getPropertyValue("--sheen-x"));
  await page.mouse.move(box.x + 20, box.y + 20);
  await nextFrames(page, 3);
  const first = await sheen();
  await page.mouse.move(box.x + box.width - 20, box.y + box.height - 20);
  await nextFrames(page, 3);
  expect(await sheen()).not.toBe(first);
});

test("modern look: a dark biometric data page with chip and ghost photo", async ({ page }) => {
  await page.goto("/");
  await waitForStage(page);
  const card = page.locator(".passport").first();
  const darkness = await card.evaluate((element) => {
    const color = getComputedStyle(element).backgroundColor;
    const [r, g, b] = color.match(/[\d.]+/g).map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  });
  expect(darkness).toBeLessThan(0.2);
  await expect(card.locator(".passport__chip")).toHaveCount(1);
  await expect(card.locator(".passport__ghost")).toHaveCount(1);
  const font = await card.locator(".passport__name").first().evaluate((element) => getComputedStyle(element).fontFamily);
  expect(font).toMatch(/Space Grotesk/);
});


test("a turned page's other side is hidden, never drawn through the next page", async ({ page }, testInfo) => {
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const last = await page.locator("#passport").evaluate((element) => Number(element.dataset.units) - 1);
  await scrollToTurn(page, last);
  const faces = await page.locator("#passport .passport-book__face").evaluateAll((all) =>
    all.map((face) => {
      const own = face.style.getPropertyValue("--t");
      const leaf = face.closest(".passport-book__leaf");
      const t = parseFloat(own || (leaf && leaf.style.getPropertyValue("--t")) || "0");
      return { opacity: getComputedStyle(face).opacity, t, kind: face.className };
    })
  );
  const single = testInfo.project.name === "mobile";
  for (const face of faces) {
    const turned = face.t >= 0.5;
    const shouldShow = single ? !turned : face.kind.includes("--front") ? !turned : face.kind.includes("--back") ? turned : true;
    if (!shouldShow) expect(face.opacity, face.kind).toBe("0");
  }
  // On the last spread at least one face is hidden (a turned leaf's front, or a turned single page).
  expect(faces.some((face) => face.opacity === "0")).toBe(true);
});
