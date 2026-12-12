import { test, expect } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_JOURNEY } from "../src/lib/journey/defaults.js";
import { addStop, moveStop, normalizeJourney, removeStop } from "../src/lib/journey/normalize.js";

// The admin Journey editor: list helpers it relies on, and that the admin
// page ships the editor and still loads cleanly.
const ids = (stops) => stops.map((stop) => stop.id);
const languages = [{ code: "en" }, { code: "fa" }, { code: "de" }];

test("moveStop moves one place and stops at the ends", () => {
  const stops = normalizeJourney(undefined).stops;
  expect(ids(moveStop(stops, 1, -1)).slice(0, 2)).toEqual(["chalus", "intro"]);
  expect(ids(moveStop(stops, 0, -1))).toEqual(ids(stops));
  expect(ids(moveStop(stops, stops.length - 1, 1))).toEqual(ids(stops));
  // The input is left untouched.
  expect(ids(stops)[0]).toBe("intro");
});

test("addStop appends a blank stop with a unique id and every language", () => {
  const stops = normalizeJourney(undefined, DEFAULT_JOURNEY, languages).stops;
  const once = addStop(stops, languages);
  const twice = addStop(once, languages);
  const added = twice.slice(-2);
  expect(new Set(ids(twice)).size).toBe(twice.length);
  expect(added[0].id).not.toBe(added[1].id);
  expect(Object.keys(added[0].title).sort()).toEqual(["de", "en", "fa"]);
  expect(added[0].lat).toBeNull();
  expect(added[0].visible).toBe(true);
});

test("removeStop drops the stop with that id", () => {
  const stops = normalizeJourney(undefined).stops;
  const without = removeStop(stops, "msc");
  expect(ids(without)).not.toContain("msc");
  expect(without.length).toBe(stops.length - 1);
});

test("admin page ships the journey editor and loads without errors", async ({ page }) => {
  const dir = path.join(process.cwd(), "out/_next/static/chunks");
  const files = (await readdir(dir, { recursive: true })).filter((name) => name.endsWith(".js"));
  let found = false;
  for (const name of files) {
    if ((await readFile(path.join(dir, name), "utf8")).includes("journey-editor")) found = true;
  }
  expect(found).toBe(true);

  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text());
  });
  await page.route(/firestore|firebasestorage|identitytoolkit|securetoken|emailjs/, (route) => route.abort());
  await page.goto("/admin/");
  await expect(page.locator("#loginScreen")).toBeVisible();
  expect(problems).toEqual([]);
});
