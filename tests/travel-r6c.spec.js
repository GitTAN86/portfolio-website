import { test, expect } from "@playwright/test";
import { BLOCKED, blockFirebase, waitForStage } from "./helpers/journey.js";

// Round 6c (owner feedback): passport pages never scroll inside. Whatever
// does not fit continues on the next page, and entry stamps look stamped by
// hand: different shapes and inks, tilted, not in neat rows.

const serveFields = (page, fields) =>
  page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields }) });
    }
    return route.abort();
  });

const manyCertifications = async (page, count) => {
  const { DEFAULT_JOURNEY } = await import("../src/lib/journey/defaults.js");
  const journey = JSON.parse(JSON.stringify(DEFAULT_JOURNEY));
  journey.certifications = Array.from({ length: count }, (_, i) => ({
    name: { en: `Certificate number ${i + 1}` },
    issuer: { en: ["SAP", "AWS", "Google", "Microsoft"][i % 4] },
  }));
  return { journey: { stringValue: JSON.stringify(journey) } };
};

const longSlide = (sentences) => ({
  mapValue: {
    fields: {
      image: { stringValue: "/images/pic1.jpg" },
      title: { mapValue: { fields: { en: { stringValue: "A long story" } } } },
      text: {
        mapValue: {
          fields: {
            en: {
              stringValue: `<p>${Array.from({ length: sentences }, (_, i) => `Sentence ${i + 1} of the story goes on for a while to fill the line.`).join(" ")}</p>`,
            },
          },
        },
      },
    },
  },
});

// Every pinned page: no scrolling inside, and nothing cut off.
const expectNoInnerScrolling = async (page) => {
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const report = await page.locator("#passport .passport-page").evaluateAll((pages) =>
    pages.map((element, index) => {
      const style = getComputedStyle(element);
      return { index, overflowY: style.overflowY, over: element.scrollHeight - element.clientHeight };
    })
  );
  expect(report.length).toBeGreaterThan(0);
  for (const row of report) {
    expect(["auto", "scroll"], `page ${row.index} scrolls`).not.toContain(row.overflowY);
    expect(row.over, `page ${row.index} is cut off`).toBeLessThanOrEqual(1);
  }
};

test("passport pages never scroll inside", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await expectNoInnerScrolling(page);
});

test("many entry stamps continue on further pages", async ({ page }) => {
  await serveFields(page, await manyCertifications(page, 16));
  await page.goto("/");
  await waitForStage(page);
  await expectNoInnerScrolling(page);
  await expect(page.locator("#passport .entry-stamp")).toHaveCount(16);
  const stampPages = await page.locator("#passport .passport-page:has(.entry-stamp)").count();
  expect(stampPages).toBeGreaterThan(1);
  await expect(page.locator("#passport .entry-stamp").last()).toContainText("Certificate number 16");
});

test("a long About text continues on the next page, every word kept", async ({ page }) => {
  await serveFields(page, { aboutSlides: { arrayValue: { values: [longSlide(40)] } } });
  await page.goto("/");
  await waitForStage(page);
  await expectNoInnerScrolling(page);
  const holderPages = page.locator("#passport .passport-page:has(.holder)");
  expect(await holderPages.count()).toBeGreaterThan(1);
  const text = (await page.locator("#passport .holder__text").allInnerTexts()).join(" ");
  for (const n of [1, 20, 40]) expect(text).toContain(`Sentence ${n} of the story`);
});

test("each About slide is its own page, turned by scrolling, not buttons", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  await expect(page.locator("#passport .holder__turn-btn")).toHaveCount(0);
  const names = await page.locator("#passport .holder__name").allInnerTexts();
  expect(new Set(names).size).toBeGreaterThan(1);
});

test("entry stamps look stamped by hand: tilted, in different shapes and inks", async ({ page }) => {
  await serveFields(page, await manyCertifications(page, 8));
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#passport .entry-stamp")).toHaveCount(8);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const stamps = await page.locator("#passport .entry-stamp").evaluateAll((elements) =>
    elements.map((element) => ({
      shape: element.dataset.shape,
      ink: getComputedStyle(element).color,
      tilt: getComputedStyle(element).getPropertyValue("--tilt").trim(),
    }))
  );
  expect(new Set(stamps.map((s) => s.shape)).size).toBeGreaterThanOrEqual(3);
  expect(new Set(stamps.map((s) => s.ink)).size).toBeGreaterThanOrEqual(3);
  const tilts = stamps.map((s) => parseFloat(s.tilt)).filter((t) => Number.isFinite(t));
  expect(tilts.length).toBe(stamps.length);
  expect(new Set(tilts).size).toBeGreaterThanOrEqual(4);
  expect(tilts.some((t) => Math.abs(t) >= 5)).toBe(true);
});

test("on wide screens Skills opens a fresh spread, with an empty page if needed", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "two pages side by side");
  // No About slides: About is the travel record alone, one page.
  await serveFields(page, { aboutSlides: { arrayValue: { values: [] } } });
  await page.goto("/");
  await waitForStage(page);
  await page.locator("#passport[data-paginated]").waitFor({ state: "attached" });
  const order = await page.locator("#passport .passport-book__face").evaluateAll((faces) => faces.map((face) => face.dataset.page));
  const firstSkills = order.findIndex((group) => group === "visas" || group === "entry");
  expect(firstSkills % 2).toBe(0);
  expect(order).toContain("blank");
});
