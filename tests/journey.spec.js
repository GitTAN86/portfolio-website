import { test, expect } from "@playwright/test";

// The Journey section: every chapter in the DOM, rail, keys, card and the
// Lite timeline. Firebase is blocked, so the built-in story is shown.
const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

test.beforeEach(async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
});

const openNavIfCollapsed = async (page) => {
  const toggle = page.locator(".site-header__toggle");
  if (await toggle.isVisible()) await toggle.click();
};

const activeStop = (page) => page.locator("#journey").getAttribute("data-active-stop");

test("every chapter is in the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#journey h1")).toContainText("Bahman");
  await expect(page.locator(".journey-chapter")).toHaveCount(8);
  await expect(page.locator('.journey-chapter[data-stop-id="chalus"] h2')).toContainText("Computer Science");
  await expect(page.locator('.journey-chapter[data-stop-id="chalus"]')).toContainText("Chalus");
});

test("rail opens the right chapter", async ({ page }) => {
  await page.goto("/");
  const rail = page.locator(".journey-rail button");
  await rail.nth(5).click();
  await expect(page.locator(".journey-card h2")).toContainText("SAP");
  await expect(rail.nth(5)).toHaveAttribute("aria-current", "step");
  await expect.poll(() => activeStop(page)).toBe("sap");
});

test("keyboard moves through chapters", async ({ page }) => {
  await page.goto("/");
  // Keys are handled once the Journey is ready.
  await page.locator("#journey[data-ready]").waitFor({ state: "attached" });
  await page.locator(".journey-rail button").first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => activeStop(page)).toBe("move");
  await page.keyboard.press("5");
  await expect.poll(() => activeStop(page)).toBe("sap");
});

test("RTL keys: ArrowLeft advances in Persian", async ({ page }) => {
  await page.goto("/");
  await openNavIfCollapsed(page);
  await page.getByRole("combobox", { name: "Language" }).selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  if (await page.locator(".site-header__toggle").isVisible()) await page.keyboard.press("Escape");
  await page.locator(".journey-rail button").first().focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => activeStop(page)).toBe("chalus");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => activeStop(page)).toBe("intro");
});

test("Escape closes the card and restores focus", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator(".journey-rail button").nth(3);
  await trigger.click();
  const card = page.locator(".journey-card");
  await expect(card).toBeVisible();
  await expect(card).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("Lite timeline on reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".journey-lite")).toBeVisible();
  await expect(page.locator(".journey-globe-slot")).toHaveCount(0);
  const chapters = page.locator(".journey-chapter");
  await expect(chapters).toHaveCount(8);
  for (let i = 0; i < 8; i += 1) {
    await chapters.nth(i).scrollIntoViewIfNeeded();
    await expect(chapters.nth(i)).toBeVisible();
  }
});

test("Lite toggle persists", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".journey-globe-slot")).toHaveCount(1);
  await openNavIfCollapsed(page);
  await page.getByRole("button", { name: /lite/i }).click();
  // (On phones the menu closes after the choice, so check the toggle itself.)
  await expect(page.locator(".journey-lite-toggle")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".journey-lite")).toBeVisible();
  await page.reload();
  await expect(page.locator(".journey-lite")).toBeVisible();
  await expect(page.locator(".journey-globe-slot")).toHaveCount(0);
});

test("journey disabled still shows the name and actions", async ({ page }) => {
  await page.unroute(BLOCKED);
  await page.route(/firebasestorage|identitytoolkit|securetoken|api\.emailjs\.com/, (route) => route.abort());
  await page.route(/firestore\.googleapis\.com/, (route) => {
    if (route.request().method() === "GET" && /content\/main/.test(route.request().url())) {
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ fields: { journey: { mapValue: { fields: { enabled: { booleanValue: false } } } } } }),
      });
    }
    return route.abort();
  });
  await page.goto("/");
  await expect(page.locator(".journey-chapters")).toHaveCount(0);
  await expect(page.locator("#journey h1")).toContainText("Bahman");
  await expect(page.locator(".passport__actions").getByRole("link", { name: /get in touch/i })).toBeVisible();
});
