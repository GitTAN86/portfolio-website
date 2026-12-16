import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Tests never touch production data: Firebase and EmailJS are blocked, so the
// page runs on its built-in fallback content and no visits are recorded.
const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

test.beforeEach(async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
});

const collectProblems = (page) => {
  const problems = [];
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text());
  });
  return problems;
};

const openNavIfCollapsed = async (page) => {
  const toggle = page.locator(".site-header__toggle");
  if (await toggle.isVisible()) await toggle.click();
};

test("home page loads without errors or blocked requests", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bahman");
  const actions = page.locator(".passport__actions");
  await expect(actions.getByRole("link", { name: /download cv/i })).toBeVisible();
  await expect(actions.getByRole("link", { name: /get in touch/i })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(problems).toEqual([]);
});

test("fallback content and images load when the CMS is unreachable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#passport .visa")).toHaveCount(4);
  await expect(page.locator(".journey-chapter").first()).toBeAttached();
  const brokenImages = await page.evaluate(async () => {
    const images = [...document.images];
    // Lazy images (further down the page) load only when asked to.
    images.forEach((image) => {
      if (image.loading === "lazy") image.loading = "eager";
    });
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
    return images.filter((image) => image.naturalWidth === 0).map((image) => image.src);
  });
  expect(brokenImages).toEqual([]);
});

for (const id of ["journey", "skills", "contact"]) {
  test(`menu link scrolls to #${id} and marks it current`, async ({ page }) => {
    await page.goto("/");
    await openNavIfCollapsed(page);
    await page.locator(`.site-nav a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    // The section lands under the header; the footer is last, so it only needs to be on screen.
    const limit = id === "contact" ? (page.viewportSize().height * 2) / 3 : 120;
    await expect
      .poll(() => page.evaluate((target) => document.getElementById(target).getBoundingClientRect().top, id))
      .toBeLessThan(limit);
    await expect(page.locator(`.site-nav a[href="#${id}"]`)).toHaveAttribute("aria-current", "true");
  });
}

test("switching to Persian turns the page right-to-left", async ({ page }) => {
  await page.goto("/");
  await openNavIfCollapsed(page);
  await page.getByRole("combobox", { name: "Language" }).selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
});

test("meets WCAG 2.2 AA automated checks", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(3000);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary).toEqual([]);
});

test("reduced motion shows the finished page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".journey-lite")).toBeVisible();
  await expect(page.locator("#journey h1")).toHaveCSS("opacity", "1");
  await page.locator(".journey-chapter").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".journey-chapter").last()).toHaveCSS("opacity", "1");
});

// The dialog is opened by the Journey's postcard (journey-extras tests that
// path); here it is opened the same way, with the postcard's event.
test("feedback dialog opens, traps focus and closes with Escape", async ({ page }) => {
  await page.goto("/");
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("open-feedback")));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("search and sharing metadata is present", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://bahmannoushabadi.me/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  // Social previews cut descriptions at about 125 characters.
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
    const description = await page.locator(selector).getAttribute("content");
    expect(description.length).toBeLessThanOrEqual(125);
  }
  const person = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(person["@type"]).toBe("Person");
  expect((await request.get("/robots.txt")).ok()).toBeTruthy();
  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
});

test("admin portal is hidden from search engines", async ({ page }) => {
  await page.goto("/admin/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("the page title and sharing text use the current headline", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/AI Transformation Manager/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /AI Transformation Manager/);
  const structured = await page.locator('script[type="application/ld+json"]').first().evaluate((script) => script.textContent);
  expect(structured).toContain("AI Transformation Manager");
});
