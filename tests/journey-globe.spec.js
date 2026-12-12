import { test, expect } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";

// The WebGL globe behind the journey, and how it steps aside when WebGL
// can't be used. Firebase is blocked unless a test serves its own CMS.
const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

const collectProblems = (page) => {
  const problems = [];
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" || /Content Security Policy|Refused to/i.test(message.text())) {
      problems.push(message.text());
    }
  });
  return problems;
};

const serveCms = (page, fields) =>
  page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields }) });
    }
    return route.abort();
  });

const globe = (page) => page.locator(".journey-globe-slot canvas");

test("globe canvas appears after load", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(globe(page)).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".journey-globe-slot")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("#journey")).toHaveAttribute("data-globe", "ready");
  await page.waitForTimeout(1000);
  expect(problems.filter((problem) => !/Failed to load resource|ERR_FAILED/.test(problem))).toEqual([]);
});

test("globe follows the active chapter", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("#journey")).toHaveAttribute("data-globe", "ready");
  await page.locator(".journey-rail button").nth(2).click();
  await expect(page.locator("#journey")).toHaveAttribute("data-active-stop", "move");
  await expect(page.locator("#journey")).toHaveAttribute("data-globe-stop", "move");
});

test("skips pins without coordinates", async ({ page }) => {
  const stop = {
    mapValue: {
      fields: {
        id: { stringValue: "x2" },
        title: { mapValue: { fields: { en: { stringValue: "No place" } } } },
      },
    },
  };
  await serveCms(page, { journey: { mapValue: { fields: { stops: { arrayValue: { values: [stop] } } } } } });
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(page.locator('.journey-chapter[data-stop-id="x2"]')).toContainText("No place");
  await expect(page.locator("#journey")).toHaveAttribute("data-globe", "ready");
  await page.locator(".journey-rail button").last().click();
  await expect(page.locator("#journey")).toHaveAttribute("data-active-stop", "x2");
  await page.waitForTimeout(500);
  expect(problems.filter((problem) => !/Failed to load resource|ERR_FAILED/.test(problem))).toEqual([]);
});

test("falls back to Lite when WebGL is missing", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (/webgl/i.test(type)) return null;
      return original.call(this, type, ...rest);
    };
  });
  await page.goto("/");
  await expect(page.locator(".journey-lite")).toBeVisible();
  await expect(globe(page)).toHaveCount(0);
});

test("switches to Lite when the WebGL context is lost", async ({ page }) => {
  await page.route(BLOCKED, (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("#journey")).toHaveAttribute("data-globe", "ready");
  await page.evaluate(() => {
    const canvas = document.querySelector(".journey-globe-slot canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    gl.getExtension("WEBGL_lose_context").loseContext();
  });
  await expect(page.locator(".journey-lite")).toBeVisible();
  await expect(page.locator(".journey-chapter")).toHaveCount(8);
});

test("stays within the bundle budget", async () => {
  const dir = path.join(process.cwd(), "out/_next/static/chunks");
  const files = (await readdir(dir, { recursive: true })).filter((name) => name.endsWith(".js"));
  let total = 0;
  let found = 0;
  for (const name of files) {
    const source = await readFile(path.join(dir, name));
    if (!source.includes("WebGLRenderer")) continue;
    found += 1;
    total += gzipSync(source).length;
  }
  expect(found).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(180 * 1024);
});
