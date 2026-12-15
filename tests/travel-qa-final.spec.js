import { test, expect } from "@playwright/test";
import { blockFirebase, nextFrames, openChapter, openNavIfCollapsed, scrollToSection, waitForScrollEnd, waitForStage } from "./helpers/journey.js";

// Final independent QA (December 2026): the new issues N1–N15 and the
// partly fixed findings it reported. Each test reproduces the reviewer's
// steps.

const visiblePageKeys = (page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll("#passport .passport-book__face"))
      .filter((face) => {
        const r = face.getBoundingClientRect();
        return getComputedStyle(face).opacity !== "0" && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      })
      .map((face) => face.dataset.page)
  );

const goToSkillsPage = async (page) => {
  await openNavIfCollapsed(page);
  await page.locator('.site-nav a[href="#skills"]').click();
  await waitForScrollEnd(page);
  await nextFrames(page, 4);
};

test("N1 the passport keeps the reader's page when the window is resized", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop resize");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  await goToSkillsPage(page);
  expect(await visiblePageKeys(page)).toContain("visas");
  await page.setViewportSize({ width: 820, height: 1000 });
  await page.waitForTimeout(900);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  await page.waitForTimeout(400);
  expect(await visiblePageKeys(page)).toContain("visas");
});

test("N1 the passport keeps the reader's page when a phone rotates", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone rotate");
  await page.setViewportSize({ width: 390, height: 844 });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  await goToSkillsPage(page);
  expect(await visiblePageKeys(page)).toContain("visas");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(900);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  await page.waitForTimeout(400);
  expect(await visiblePageKeys(page)).toContain("visas");
});

test("N2 a newly opened card starts at its top", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop card");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 5);
  await page.locator(".journey-card").evaluate((card) => (card.scrollTop = card.scrollHeight));
  await page.locator(".journey-rail__button").nth(6).click();
  await page.waitForTimeout(800);
  expect(await page.locator(".journey-card").evaluate((card) => card.scrollTop)).toBe(0);
});

for (const width of [768, 820, 1000]) {
  test(`N3 the departures board fits and reads well at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "tablet widths");
    await page.setViewportSize({ width, height: 1024 });
    await blockFirebase(page);
    await page.goto("/");
    await waitForStage(page);
    await scrollToSection(page, "projects");
    const fit = await page.evaluate(() => {
      const board = document.querySelector("#projects .board").getBoundingClientRect();
      const table = document.querySelector("#projects .board__table").getBoundingClientRect();
      const what = document.querySelector("#projects .board__what").getBoundingClientRect();
      const pills = Array.from(document.querySelectorAll("#projects .board__status > *")).map((p) => p.getBoundingClientRect().right);
      return { boardRight: board.right, tableRight: table.right, what: what.width, pills: Math.max(...pills), width: innerWidth };
    });
    expect(fit.tableRight).toBeLessThanOrEqual(fit.boardRight + 1);
    expect(fit.pills).toBeLessThanOrEqual(fit.boardRight);
    expect(fit.what).toBeGreaterThanOrEqual(200);
  });
}

test("N4 Escape on a card opened with More hands focus back to More, on screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".journey-start").focus();
  await page.keyboard.press("Enter");
  await waitForScrollEnd(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.locator("#journey[data-card-open]").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const focused = await page.evaluate(() => {
    const element = document.activeElement;
    const r = element.getBoundingClientRect();
    return { tag: element.tagName, inView: r.bottom > 0 && r.top < innerHeight };
  });
  expect(focused.tag).not.toBe("BODY");
  expect(focused.inView).toBe(true);
  // The next Tab carries on forward (to the next chapter), never back to
  // the top of the page.
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.press("Tab");
  await nextFrames(page, 4);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(before - 2);
});

test("N5 landscape phone: passport pages show whole photos and no heading-only pages", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "landscape phone");
  await page.setViewportSize({ width: 844, height: 390 });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const report = await page.locator("#passport .passport-book__book .passport-page").evaluateAll((pages) =>
    pages.map((p) => {
      const units = p.querySelectorAll(".holder__photo, .holder__name, .holder__text p, .record li, .visa, .entry-stamp").length;
      return { over: p.scrollHeight - p.clientHeight, units, blank: p.classList.contains("passport-page--blank") };
    })
  );
  for (const row of report) {
    expect(row.over).toBeLessThanOrEqual(1);
    if (!row.blank) expect(row.units).toBeGreaterThan(0);
  }
  const photos = await page.locator("#passport .passport-book__book .holder__photo").evaluateAll((imgs) =>
    imgs.map((img) => {
      const pageBox = img.closest(".passport-page").getBoundingClientRect();
      return img.getBoundingClientRect().bottom <= pageBox.bottom + 1;
    })
  );
  expect(photos.every(Boolean)).toBe(true);
});

test("N6 Tab past an open card leaves it for the chapter, never loops", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, 5);
  await waitForScrollEnd(page);
  const seen = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => (document.activeElement.closest(".journey-card") ? "card" : document.activeElement.className)));
  }
  // Focus leaves the card and does not come back to it by itself.
  const firstOut = seen.findIndex((where) => where !== "card");
  expect(firstOut).toBeGreaterThanOrEqual(0);
  expect(seen.slice(firstOut).includes("card")).toBe(false);
});

test("N7 a menu link moves keyboard focus to its section", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "keyboard");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator('.site-nav a[href="#projects"]').focus();
  await page.keyboard.press("Enter");
  await waitForScrollEnd(page);
  await page.keyboard.press("Tab");
  await nextFrames(page, 4);
  const inProjects = await page.evaluate(() => {
    const element = document.activeElement;
    const r = element.getBoundingClientRect();
    return Boolean(element.closest("#projects, #contact")) && r.top < innerHeight && r.bottom > 0;
  });
  expect(inProjects).toBe(true);
});

test("N8 Persian: English fallbacks on the rail and in the travel record read left to right", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu on desktop");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await expect(page.locator(".journey-rail__button").nth(7).locator(".journey-rail__label > span")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("#passport .record li .record__line").last()).toHaveAttribute("dir", "ltr");
});

test("N9 no passport page holds a single leftover row when the one before it has several", async ({ page }) => {
  await blockFirebase(page);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const counts = await page.locator('#passport .passport-book__face[data-page="record"] .record li').evaluateAll((rows) => {
    const byPage = new Map();
    rows.forEach((row) => {
      const key = row.closest(".passport-book__face");
      byPage.set(key, (byPage.get(key) || 0) + 1);
    });
    return [...byPage.values()];
  });
  if (counts.length > 1) expect(counts[counts.length - 1]).toBeGreaterThanOrEqual(2);
});

test("N11 the phone rail strip has a solid backing over chapter text", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone strip");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const backing = await page.locator(".journey-rail").evaluate((rail) => {
    const style = getComputedStyle(rail);
    const alpha = (style.backgroundColor.match(/[\d.]+/g) || []).map(Number)[3];
    return { bg: style.backgroundColor, alpha: alpha === undefined ? 1 : alpha, width: rail.getBoundingClientRect().width };
  });
  expect(backing.alpha).toBeGreaterThanOrEqual(0.85);
  expect(backing.width).toBeGreaterThanOrEqual(page.viewportSize().width - 1);
});

test("N12 the ghost photo never sits under the passport buttons (German)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu on desktop");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("de");
  await page.waitForTimeout(400);
  const hits = await page.evaluate(() => {
    const ghost = document.querySelector(".passport__ghost").getBoundingClientRect();
    return Array.from(document.querySelectorAll(".passport__btn")).some((b) => {
      const r = b.getBoundingClientRect();
      return Math.min(r.right, ghost.right) - Math.max(r.left, ghost.left) > 0 && Math.min(r.bottom, ghost.bottom) - Math.max(r.top, ghost.top) > 0;
    });
  });
  expect(hits).toBe(false);
});

test("N13 the board's status reads 'Live · visit'", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const text = await page.locator("#projects .board__status a").first().evaluate((a) => a.innerText.replace(/\s+/g, " ").trim());
  expect(text.startsWith("Live · visit")).toBe(true);
});

test("N14 the phone menu closes after switching language or Lite view", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone menu");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openNavIfCollapsed(page);
  await page.locator(".site-header select").first().selectOption("de");
  await expect(page.locator(".site-header__toggle")).toHaveAttribute("aria-expanded", "false");
  await openNavIfCollapsed(page);
  await page.locator(".journey-lite-toggle").click();
  await expect(page.locator(".site-header__toggle")).toHaveAttribute("aria-expanded", "false");
});

test("N15 the message dialog uses the site's night and gold look", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("open-feedback")));
  const look = await page.locator(".feedback-dialog .submit-btn").evaluate((button) => getComputedStyle(button).backgroundImage);
  expect(look).not.toMatch(/142, 36, 170|8e24aa/i);
});

test("7.4 no hard colour seam where the Journey meets the passport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one size");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const [journeyEnd, passportStart] = await page.evaluate(() => {
    const colour = (element) => getComputedStyle(element).backgroundColor;
    return [colour(document.getElementById("journey")), colour(document.body)];
  });
  // The Journey has no backdrop of its own over the page's night sky.
  expect(journeyEnd === "rgba(0, 0, 0, 0)" || journeyEnd === passportStart).toBe(true);
});

test("5.5 small phone: both passport buttons are on the first screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "small phone");
  await page.setViewportSize({ width: 320, height: 568 });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const bottoms = await page.locator(".passport__btn").evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().bottom));
  bottoms.forEach((bottom) => expect(bottom).toBeLessThanOrEqual(568));
});
