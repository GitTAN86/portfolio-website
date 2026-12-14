import { test, expect } from "@playwright/test";
import { BLOCKED, blockFirebase, scrollToSection, waitForStage } from "./helpers/journey.js";

// Round 7: Projects as a departures board, Contact as the departure gate
// with boarding passes, an inline postcard and check-in desks. No floating
// buttons; the lock sits in the footer line.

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

test("projects are a departures board", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const board = page.locator("#projects .board");
  const rows = board.locator(".board__row");
  await expect(rows).toHaveCount(4);
  const first = rows.first();
  await expect(first.locator(".flap__letter")).toHaveCount("ChapterVerve".length);
  await expect(first).toContainText("ChapterVerve");
  await expect(first.locator(".board__status")).toHaveAttribute("data-status", "live");
  await expect(first.locator(".board__status a")).toHaveAttribute("href", "https://chapterverve.com");
  await expect(rows.nth(1).locator(".board__status")).toHaveAttribute("data-status", "request");
  await expect(page.locator("#projects .lounge li")).toHaveCount(2);
});

test("long names wrap between words, never inside one", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const word = page.locator("#projects .board__row").nth(1).locator(".flap__word").nth(2);
  await expect(word).toHaveText("Ecosystem");
  const tops = await word.locator(".flap__letter").evaluateAll((letters) => letters.map((l) => Math.round(l.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test("a CMS status overrides the board default", async ({ page }) => {
  await serveJourney(page, (journey) => {
    journey.projects.items[1].status = { en: "Boarding soon" };
  });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#projects .board__row").nth(1).locator(".board__status")).toHaveText(/Boarding soon/);
});

test("the board flips in once; not with reduced motion", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const board = page.locator("#projects .board");
  await expect(board).not.toHaveAttribute("data-flipped", /.*/);
  await scrollToSection(page, "projects");
  await expect(board).toHaveAttribute("data-flipped", "true");
  const animation = await board.locator(".flap__letter").first().evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).not.toBe("none");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator("#projects .board").waitFor();
  const still = await page.locator("#projects .flap__letter").first().evaluate((element) => getComputedStyle(element).animationName);
  expect(still).toBe("none");
});

test("no projects hides the board; no awards hides the lounge", async ({ page }) => {
  await serveJourney(page, (journey) => {
    journey.projects.items = [];
  });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#projects .board")).toHaveCount(0);
  await expect(page.locator("#projects .lounge")).toHaveCount(1);
});

test("no projects and no awards: no Projects section or menu link", async ({ page }) => {
  await serveJourney(page, (journey) => {
    journey.projects.items = [];
    journey.awards.items = [];
  });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator("#projects")).toHaveCount(0);
  await expect(page.locator('.site-nav a[href="#projects"]')).toHaveCount(0);
});

test("the gate has boarding passes, the postcard and check-in desks", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const gate = page.locator("#contact.gate");
  await expect(gate.locator(".gate__sign")).toContainText(/Gate\s*\d+/);
  await expect(gate.locator("h2")).toHaveText("Next destination: your team?");
  await expect(gate.locator(".boarding-pass").first()).toHaveAttribute("href", /\.pdf|alt=media/);
  await expect(gate.locator(".gate__postcard form")).toHaveCount(1);
  await expect(gate.locator('.gate__desk[href^="https://www.linkedin.com/"]')).toHaveCount(1);
  await expect(gate.locator('.gate__desk[href^="mailto:"]')).toHaveCount(1);
  await expect(gate.locator('.gate__desk[href^="https://wa.me/"]')).toHaveCount(1);
});

const fillPostcard = async (page) => {
  const postcard = page.locator(".gate__postcard");
  await postcard.getByLabel(/name/i).fill("Ada");
  await postcard.getByLabel(/email/i).fill("ada@example.com");
  await postcard.getByLabel(/message/i).fill("Hello from the test");
  await postcard.getByRole("button", { name: /send/i }).click();
  return postcard;
};

test("the postcard sends through EmailJS and says so", async ({ page }) => {
  await page.route(BLOCKED, (route) =>
    /api\.emailjs\.com/.test(route.request().url()) ? route.fulfill({ status: 200, body: "OK" }) : route.abort()
  );
  await page.goto("/");
  await waitForStage(page);
  const postcard = await fillPostcard(page);
  await expect(postcard.getByRole("status")).toHaveText(/sent/i);
});

test("a failed postcard says what to do", async ({ page }) => {
  await page.route(BLOCKED, (route) =>
    /api\.emailjs\.com/.test(route.request().url()) ? route.fulfill({ status: 500, body: "fail" }) : route.abort()
  );
  await page.goto("/");
  await waitForStage(page);
  const postcard = await fillPostcard(page);
  await expect(postcard.getByRole("status")).toHaveText(/try again|email/i);
});

test("postcard and dialog speak the page language", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu is in the phone menu");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  const postcard = page.locator(".gate__postcard");
  await expect(postcard.locator("h3")).toHaveText("ارسال کارت پستال");
  await expect(postcard.getByRole("button")).not.toHaveText(/send/i);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("open-feedback")));
  await expect(page.locator(".feedback-dialog h2")).not.toHaveText(/Leave Feedback/);
});

test("no floating buttons cover the page; the lock is in the footer line", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator(".floating-btn")).toHaveCount(0);
  await expect(page.locator("footer.gate-footer .admin-link-btn")).toHaveCount(1);
  const fixed = await page.locator(".admin-link-btn").evaluate((element) => getComputedStyle(element).position);
  expect(fixed).not.toBe("fixed");
  await expect(page.locator(".footer, footer#contact")).toHaveCount(0);
});

test("Persian mirrors the board and the gate", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "columns side by side on wide screens");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await page.locator(".site-header select").first().selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const [name, status] = await page.evaluate(() => {
    const row = document.querySelector("#projects .board__row");
    return [".board__name", ".board__status"].map((s) => row.querySelector(s).getBoundingClientRect().left);
  });
  expect(name).toBeGreaterThan(status);
  const [intro, passes] = await page.evaluate(() =>
    [".gate__intro", ".gate__documents"].map((s) => document.querySelector(s).getBoundingClientRect().left)
  );
  expect(intro).toBeGreaterThan(passes);
});

test("the page is never wider than the screen", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  // Compared with the device's own width: on a phone, wider content makes
  // the browser zoom out, which also widens innerWidth.
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);
});

test("the board and the gate sit in front of night-airport scenes that load lazily and stay silent", async ({ page }, testInfo) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  for (const [id, name] of [["projects", "terminal"], ["contact", "gate"]]) {
    const img = page.locator(`#${id} .backdrop img`);
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAttribute("alt", "");
    await expect(img).toHaveAttribute("loading", "lazy");
    await expect(page.locator(`#${id} .backdrop`)).toHaveAttribute("aria-hidden", "true");
    await scrollToSection(page, id);
    await expect.poll(() => img.evaluate((element) => element.currentSrc)).toContain(
      testInfo.project.name === "mobile" ? `${name}-720.webp` : `${name}-1920.webp`
    );
  }
});

test("flap rows never end in a blank tile; a long one-word name stays on one row on wide screens", async ({ page }, testInfo) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const blanks = await page.locator("#projects .flap__letter").evaluateAll((letters) => letters.filter((l) => !l.textContent.trim()).length);
  expect(blanks).toBe(0);
  test.skip(testInfo.project.name !== "desktop", "phones wrap long names");
  const tops = await page
    .locator("#projects .board__row")
    .nth(3)
    .locator(".flap__letter")
    .evaluateAll((letters) => letters.map((l) => Math.round(l.getBoundingClientRect().top)));
  expect(tops.length).toBe("bahmannoushabadi.me".length);
  expect(new Set(tops).size).toBe(1);
});


test("built-with tags are separate items, never a separator at a line edge", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const first = page.locator("#projects .board__row").first().locator(".board__built li");
  await expect(first).toHaveCount(6);
  await expect(first.first()).toHaveText("Gemini");
  expect(await page.locator("#projects .board__built").first().innerText()).not.toContain("·");
});
