import { test, expect } from "@playwright/test";
import { BLOCKED, blockFirebase, overlapWith, scrollToSection, waitForStage } from "./helpers/journey.js";

// Round 6: About is an open passport, Skills are visa stamps, and the old
// design (confetti, colour themes, carousel, skill cards) is gone.

// Serves a CMS document whose fields are given in Firestore's REST format.
const serveFields = (page, fields) =>
  page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields }) });
    }
    return route.abort();
  });

const slide = (title, html) => ({
  mapValue: {
    fields: {
      image: { stringValue: "/images/pic1.jpg" },
      title: { mapValue: { fields: { en: { stringValue: title } } } },
      text: { mapValue: { fields: { en: { stringValue: html } } } },
    },
  },
});

test("About is an open passport: the holder and the travel record", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const spread = page.locator("#passport");
  await expect(spread.locator(".passport-page")).toHaveCount(4);
  await expect(spread.locator(".holder")).toContainText("Originally from Iran");
  const rows = spread.locator(".record li");
  await expect(rows).toHaveCount(7);
  await expect(rows.first()).toContainText("2007");
  await expect(rows.first()).toContainText("Chalus, Iran");
  await expect(rows.last()).toContainText("Europe");
  await expect(rows.last()).toContainText("Next");
});

test("several About slides become pages you can turn", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const about = page.locator("#passport");
  const count = about.locator(".holder__count");
  await expect(count).toHaveText(/^1 \/ \d+$/);
  const before = await about.locator(".holder__text").innerText();
  await about.getByRole("button", { name: /next page/i }).click();
  await expect(count).toHaveText(/^2 \/ \d+$/);
  await expect(about.locator(".holder__text")).not.toHaveText(before);
  await about.getByRole("button", { name: /previous page/i }).click();
  await expect(count).toHaveText(/^1 \/ \d+$/);
});

test("one About slide: no page-turn buttons", async ({ page }) => {
  await serveFields(page, { aboutSlides: { arrayValue: { values: [slide("Solo", "<p>Only page.</p>")] } } });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#passport .holder__text")).toHaveText("Only page.");
  await expect(page.locator("#passport").getByRole("button", { name: /next page|previous page/i })).toHaveCount(0);
});

test("HTML in the About text is shown as text and never runs", async ({ page }) => {
  await serveFields(page, {
    aboutSlides: {
      arrayValue: {
        values: [slide("Me", '<p>Hello</p><img src="x" onerror="window.__xss=1"><script>window.__xss=2</script><p>World</p>')],
      },
    },
  });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#passport .holder__text p")).toHaveText(["Hello", "World"]);
  await expect(page.locator("#passport .holder__text img, #passport .holder__text script")).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test("Skills are visa stamps; certifications are entry stamps", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const visas = page.locator("#passport .visa");
  await expect(visas).toHaveCount(4);
  await expect(visas.first()).toContainText("Operations Management");
  await expect(visas.first()).toContainText("KPI/SLA");
  const entries = page.locator("#passport .entry-stamp");
  await expect(entries).toHaveCount(3);
  await expect(entries.first()).toContainText("Generative AI Developer");
});

test("Persian mirrors the passport pages", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "two pages side by side on wide screens");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const [holder, record] = await page.evaluate(() =>
    [".holder", ".record"].map((s) => document.querySelector(`#passport ${s}`).closest(".passport-page").getBoundingClientRect().left)
  );
  expect(holder).toBeGreaterThan(record);
});

test("the old design is gone: no confetti, no colour themes, no carousel or skill cards", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  for (const id of ["about", "skills", "projects", "contact"]) {
    await scrollToSection(page, id);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.body.className)).not.toMatch(/theme-/);
  }
  await expect(page.locator(".about-grid, .coverflow-track, .skill-card, .skills-grid")).toHaveCount(0);
  // The only canvas is the globe's.
  await expect(page.locator("canvas:not(.journey-globe)")).toHaveCount(0);
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe("rgb(6, 11, 30)");
});

test("every section is visible without waiting for a reveal", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  for (const id of ["about", "skills", "projects", "contact"]) {
    await scrollToSection(page, id);
    const opacity = await page.evaluate((target) => getComputedStyle(document.getElementById(target)).opacity, id);
    expect(Number(opacity), id).toBe(1);
  }
});

test("Journey layers never reach into Skills", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await scrollToSection(page, "skills");
  expect(await overlapWith(page, ".journey-globe-slot canvas, .journey-rail, .journey-card", "passport")).toBe(0);
});

// The only write the public page makes on load is the visit record (the
// feedback form writes only when sent), so a write connection means the
// visit counter ran. (Its data follows the handshake, which tests block.)
test("a visit is still counted", async ({ page }) => {
  test.skip(!!process.env.PW_DEV_SERVER, "against npm run dev the helper marks the visit as already counted, so real stats stay clean");
  const writes = [];
  page.on("request", (request) => {
    if (/firestore\.googleapis\.com\/google\.firestore\.v1\.Firestore\/Write\//.test(request.url())) writes.push(request.url());
  });
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await expect.poll(() => writes.length, { timeout: 10000 }).toBeGreaterThan(0);
});

test("the language menu and the lock button stay readable on the night sky", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the language menu is in the phone menu");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const lightness = (selector) =>
    page.locator(selector).first().evaluate((element) => {
      // Brightness of the text over the night sky, counting its transparency.
      const [r, g, b, a = 1] = getComputedStyle(element).color.match(/[\d.]+/g).map(Number);
      return ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * a;
    });
  for (const id of ["journey", "about", "skills"]) {
    await scrollToSection(page, id);
    expect(await lightness(".lang-switcher-select"), `language menu at ${id}`).toBeGreaterThan(0.7);
    expect(await lightness(".admin-link-btn"), `lock at ${id}`).toBeGreaterThan(0.45);
  }
});
