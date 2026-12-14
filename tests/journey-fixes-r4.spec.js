import { test, expect } from "@playwright/test";
import { BLOCKED, blockFirebase, openChapter, waitForStage } from "./helpers/journey.js";

// Round 4: the chapter card and its tiles (findings 3.1–3.7).
const SAP = 5; // rail index of the SAP chapter (0 is the start)
const card = (page) => page.locator(".journey-card");

const serveJourney = async (page, change) => {
  const { DEFAULT_JOURNEY } = await import("../src/lib/journey/defaults.js");
  const journey = JSON.parse(JSON.stringify(DEFAULT_JOURNEY));
  change(journey);
  await page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields: { journey: { stringValue: JSON.stringify(journey) } } }) });
    }
    return route.abort();
  });
};

const cardFits = async (page) =>
  page.evaluate(() => {
    const box = document.querySelector(".journey-card").getBoundingClientRect();
    const header = document.querySelector(".site-header").getBoundingClientRect().bottom;
    const element = document.querySelector(".journey-card");
    return {
      top: box.top,
      bottom: box.bottom,
      header,
      height: innerHeight,
      scrolls: element.scrollHeight > element.clientHeight + 1,
      more: element.dataset.moreBelow === "true",
    };
  });

for (const [width, height] of [
  [1366, 768],
  [1280, 720],
]) {
  test(`3.1 a long card fits between the header and the screen bottom at ${width}x${height}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop sizes");
    await page.setViewportSize({ width, height });
    await blockFirebase(page);
    await page.goto("/");
    await waitForStage(page);
    await openChapter(page, SAP);
    await page.waitForTimeout(600);
    const fit = await cardFits(page);
    expect(fit.top).toBeGreaterThanOrEqual(fit.header);
    expect(fit.bottom).toBeLessThanOrEqual(fit.height);
    if (fit.scrolls) expect(fit.more).toBe(true);
    // The card uses the room the old Feedback button kept free.
    expect(fit.height - fit.bottom).toBeLessThanOrEqual(24);
  });
}

test("3.1 a card with ten bullet points still fits and says it scrolls", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop card");
  await serveJourney(page, (journey) => {
    const sap = journey.stops.find((stop) => stop.id === "sap");
    sap.highlights = Array.from({ length: 10 }, (_, i) => ({ en: `Bullet point number ${i + 1} with enough words to wrap onto a second line` }));
  });
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, SAP);
  await expect(card(page).locator(".journey-chapter__highlights li")).toHaveCount(10);
  const fit = await cardFits(page);
  expect(fit.bottom).toBeLessThanOrEqual(fit.height);
  expect(fit.scrolls).toBe(true);
  expect(fit.more).toBe(true);
});

test("3.2 figures never show a false value while counting, and tiles keep their size", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one size is enough");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  // Record every frame from before the card opens until the count is done.
  await page.evaluate(() => {
    window.__samples = [];
    const start = performance.now();
    const tick = () => {
      const values = Array.from(document.querySelectorAll(".journey-card [data-count]"));
      const tiles = Array.from(document.querySelectorAll(".journey-card .journey-metric"));
      if (values.length) {
        window.__samples.push({
          csat: values[0].textContent,
          people: values[3]?.textContent,
          // Layout sizes (the card's entrance animation scales the box).
          widths: values.map((v) => v.offsetWidth),
          heights: tiles.map((t) => t.offsetHeight),
        });
      }
      if (performance.now() - start < 4000) requestAnimationFrame(tick);
    };
    tick();
  });
  await openChapter(page, SAP);
  await page.waitForTimeout(3200);
  const samples = await page.evaluate(() => window.__samples);
  expect(samples.length).toBeGreaterThan(20);
  // It really counts (several distinct values), and every value is true.
  expect(new Set(samples.map((sample) => sample.csat)).size).toBeGreaterThanOrEqual(3);
  for (const sample of samples) {
    expect(sample.csat).toMatch(/^80→(8\d|9[0-5])%$/);
    expect(sample.people).toMatch(/^\d+\+$/);
  }
  // Sizes are steady from the moment counting starts (first value 80→80%).
  const counting = samples.slice(samples.findIndex((sample) => sample.csat !== "80→95%"));
  const first = counting[0].widths.join(",");
  expect(counting.every((s) => s.widths.join(",") === first)).toBe(true);
  const firstHeights = counting[0].heights.join(",");
  expect(counting.every((s) => s.heights.join(",") === firstHeights)).toBe(true);
});

test("3.2 with reduced motion the figures show their final values at once", async ({ page }) => {
  // Reduced motion shows the Journey as the timeline (no globe, no card).
  await page.emulateMedia({ reducedMotion: "reduce" });
  await blockFirebase(page);
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  const first = page.locator('#journey [data-count]').first();
  await first.scrollIntoViewIfNeeded();
  const seen = await first.evaluate(
    (element) =>
      new Promise((resolve) => {
        const out = new Set();
        const start = performance.now();
        const tick = () => {
          out.add(element.textContent);
          if (performance.now() - start < 1500) requestAnimationFrame(tick);
          else resolve([...out]);
        };
        tick();
      })
  );
  expect(seen).toEqual(["80→95%"]);
});

test("3.3 figures read left to right in Persian", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu on desktop");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await openChapter(page, SAP);
  const value = card(page).locator(".journey-metric__value").first();
  await expect(value).toHaveAttribute("dir", "ltr");
  await expect(value.locator("[data-count]")).toHaveText("80→95%", { timeout: 4000 });
  const [eighty, ninetyFive] = await value.locator("[data-count]").evaluate((element) => {
    const range = document.createRange();
    const text = element.firstChild;
    const at = (index) => {
      range.setStart(text, index);
      range.setEnd(text, index + 2);
      return range.getBoundingClientRect().left;
    };
    return [at(0), at(text.textContent.indexOf("95"))];
  });
  expect(eighty).toBeLessThan(ninetyFive);
});

test("3.4 English shown in place of a missing translation reads left to right", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu on desktop");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await openChapter(page, SAP);
  const summary = card(page).locator(".journey-chapter__summary");
  await expect(summary).toHaveAttribute("lang", "en");
  await expect(summary).toHaveAttribute("dir", "ltr");
  const bullet = card(page).locator(".journey-chapter__highlights li").first();
  await expect(bullet).toHaveAttribute("dir", "ltr");
});

test("3.5 the phone card shows the bullet points", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone layout");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, SAP);
  const visible = await card(page)
    .locator(".journey-chapter__highlights li")
    .evaluateAll((items) => items.filter((li) => li.getBoundingClientRect().height > 0 && getComputedStyle(li).display !== "none").length);
  expect(visible).toBeGreaterThanOrEqual(5);
});

test("3.6 a boarding pass gets its stub back after the tear", async ({ page, context }) => {
  await blockFirebase(page);
  await page.route(/\.pdf|alt=media/, (route) => route.fulfill({ status: 200, contentType: "application/pdf", body: "%PDF-1.4" }));
  await page.goto("/");
  await waitForStage(page);
  const pass = page.locator("#contact .boarding-pass").first();
  await pass.scrollIntoViewIfNeeded();
  const popup = context.waitForEvent("page").catch(() => null);
  await pass.click();
  await expect(pass).toHaveClass(/is-torn/);
  await (await popup)?.close();
  await expect(pass).not.toHaveClass(/is-torn/, { timeout: 2500 });
});

test("3.7 phone sheet: dragging the handle down closes it; it stays within the screen; it never scrolls the page", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone sheet");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await openChapter(page, SAP);
  const sheet = card(page);
  await sheet.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
  const box = await sheet.boundingBox();
  const height = page.viewportSize().height;
  expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
  const style = await sheet.evaluate((element) => ({ overscroll: getComputedStyle(element).overscrollBehaviorY, touch: getComputedStyle(element).touchAction }));
  expect(style.overscroll).toBe("contain");
  const handle = sheet.locator(".journey-card__handle");
  await expect(handle).toBeVisible();
  const h = await handle.boundingBox();
  const x = h.x + h.width / 2;
  const y = h.y + h.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 60, { steps: 4 });
  await page.mouse.move(x, y + 140, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("#journey")).not.toHaveAttribute("data-card-open", /.*/);
});
