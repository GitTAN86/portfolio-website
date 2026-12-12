import { test, expect } from "@playwright/test";

// What visitors discover along the journey: merger badges, metrics, CV
// boarding passes, the postcard, and the Projects section.
const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

const str = (value) => ({ stringValue: value });
const bool = (value) => ({ booleanValue: value });
const map = (fields) => ({ mapValue: { fields } });
const list = (values) => ({ arrayValue: { values } });

const serveCms = (page, fields) =>
  page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields }) });
    }
    return route.abort();
  });

const pass = (label, fileUrl) => map({ label: map({ en: str(label) }), fileUrl: str(fileUrl), visible: bool(true) });
const OPS_CV = "https://example.com/ops-cv.pdf";
const AI_CV = "https://example.com/ai-cv.pdf";

const finalChapter = (page) => page.locator('.journey-chapter[data-stop-id="europe"]');

test("boarding passes link to both CVs", async ({ page }) => {
  await serveCms(page, {
    cvUrl: str(OPS_CV),
    journey: map({ passes: list([pass("Operations & Leadership", ""), pass("AI Transformation", AI_CV)]) }),
  });
  await page.goto("/");
  const passes = finalChapter(page).locator(".boarding-pass");
  await expect(passes).toHaveCount(2);
  // The first pass falls back to the main CV link.
  await expect(passes.nth(0)).toHaveAttribute("href", OPS_CV);
  await expect(passes.nth(1)).toHaveAttribute("href", AI_CV);
  for (const index of [0, 1]) {
    await expect(passes.nth(index)).toHaveAttribute("target", "_blank");
    await expect(passes.nth(index)).toHaveAttribute("aria-label", /CV \(PDF, opens in a new tab\)/);
  }
});

test("a boarding pass without a file is not shown", async ({ page }) => {
  await serveCms(page, {
    cvUrl: str(OPS_CV),
    journey: map({ passes: list([pass("Operations & Leadership", ""), pass("AI Transformation", "")]) }),
  });
  await page.goto("/");
  const passes = finalChapter(page).locator(".boarding-pass");
  await expect(passes).toHaveCount(1);
  await expect(passes.first()).toHaveAttribute("href", OPS_CV);
});

test("merger badges show the company history in order", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.goto("/");
  await page.locator(".journey-rail button").nth(5).click();
  const badges = page.locator(".journey-card .journey-badge");
  await expect(badges).toHaveCount(3);
  await expect(badges.nth(0)).toContainText("2017");
  await expect(badges.nth(0)).toContainText("SellbyTel");
  await expect(badges.nth(1)).toContainText("Webhelp");
  await expect(badges.nth(2)).toContainText("Concentrix");
  await expect(badges.nth(2)).toContainText("2024");
});

test("metrics show final values under reduced motion", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const sap = page.locator('.journey-lite .journey-chapter[data-stop-id="sap"]');
  await expect(sap.locator(".journey-metric").first()).toContainText("80→95%");
  await expect(sap).toContainText("−45%");
});

test("skills appear as passport stamps", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator('.journey-chapter[data-stop-id="ai"] .passport-stamp')).toHaveCount(8);
});

test("postcard opens the feedback dialog", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.goto("/");
  const postcard = finalChapter(page).getByRole("button", { name: /postcard/i });
  await postcard.scrollIntoViewIfNeeded();
  await postcard.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(postcard).toBeFocused();
});

test("projects and awards are listed", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.goto("/");
  const projects = page.locator("#projects");
  await expect(projects.locator(".project-card")).toHaveCount(4);
  await expect(projects).toContainText("ChapterVerve");
  await expect(projects.locator(".award")).toHaveCount(2);
  await expect(page.locator('.site-nav a[href="#projects"]')).toBeAttached();
});

test("projects and awards can be hidden", async ({ page }) => {
  await serveCms(page, {
    journey: map({ projects: map({ visible: bool(false) }), awards: map({ visible: bool(false) }) }),
  });
  await page.goto("/");
  await expect(page.locator(".journey-chapter").first()).toBeAttached();
  await expect(page.locator("#projects")).toHaveCount(0);
  await expect(page.locator('.site-nav a[href="#projects"]')).toHaveCount(0);
});
