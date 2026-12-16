import { test, expect } from "@playwright/test";
import { normalizeJourney } from "../src/lib/journey/normalize.js";
import { BLOCKED, waitForStage } from "./helpers/journey.js";

// Round 9: the new content is editable in the admin (passport fields,
// certifications, project status, the gate's reply-time sentence), kept by
// the normaliser, and shown on the site when published.

test.describe("data", () => {
  test.describe.configure({ mode: "parallel" });

  test("normalizeJourney keeps the new fields", () => {
    const journey = normalizeJourney({
      passport: { surname: { en: "Noushabadi" }, givenName: { en: "Bahman" }, basedIn: { en: "Berlin" }, nextDestination: { en: "Munich" } },
      certifications: [{ name: { en: "Solutions Architect" }, issuer: { en: "AWS" } }],
      projects: { visible: true, items: [{ name: "X", url: "", summary: { en: "s" }, tags: [], status: { en: "Boarding soon" } }] },
      gate: { replyTime: { en: "I reply within two working days." } },
    });
    expect(journey.passport.basedIn.en).toBe("Berlin");
    expect(journey.passport.nextDestination.en).toBe("Munich");
    expect(journey.certifications).toEqual([expect.objectContaining({ name: expect.objectContaining({ en: "Solutions Architect" }), issuer: expect.objectContaining({ en: "AWS" }) })]);
    expect(journey.projects.items[0].status.en).toBe("Boarding soon");
    expect(journey.gate.replyTime.en).toBe("I reply within two working days.");
  });

  test("normalizeJourney gives defaults when the fields are missing", () => {
    const journey = normalizeJourney({});
    expect(journey.passport.basedIn.en).toBe("Kuala Lumpur, Malaysia");
    expect(journey.certifications.length).toBeGreaterThanOrEqual(1);
    expect(journey.gate.replyTime.en).toBe("");
    expect(journey.projects.items.every((item) => item.status.en === "")).toBe(true);
  });
});

test("the admin ships editor fields for the new content", async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one check is enough");
  const html = await (await request.get("/admin/")).text();
  const scripts = [...html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((match) => match[1]);
  expect(scripts.length).toBeGreaterThan(0);
  let code = "";
  for (const src of scripts) code += await (await request.get(src)).text();
  for (const label of ["Passport (start screen)", "Based in", "Next destination", "Certifications (entry stamps)", "Status (optional)", "Reply-time sentence", "Import content", "Export content", "Apply import", "Translate all fields", "Replace existing translations"]) {
    expect(code.includes(label), label).toBe(true);
  }
});

test("published values for the new fields show on the site", async ({ page }) => {
  const { DEFAULT_JOURNEY } = await import("../src/lib/journey/defaults.js");
  const journey = JSON.parse(JSON.stringify(DEFAULT_JOURNEY));
  journey.passport = { ...journey.passport, basedIn: { en: "Berlin, Germany" }, nextDestination: { en: "Munich" } };
  journey.certifications = [{ name: { en: "Solutions Architect" }, issuer: { en: "AWS" } }];
  journey.projects.items[1].status = { en: "Boarding soon" };
  journey.gate = { replyTime: { en: "I reply within two working days." } };
  await page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields: { journey: { stringValue: JSON.stringify(journey) } } }) });
    }
    return route.abort();
  });
  await page.goto("/");
  await waitForStage(page);
  await expect(page.locator(".passport").first()).toContainText("Berlin, Germany");
  await expect(page.locator(".passport").first()).toContainText("Munich");
  await expect(page.locator("#passport .entry-stamp")).toHaveCount(1);
  await expect(page.locator("#passport .entry-stamp")).toContainText("Solutions Architect");
  await expect(page.locator("#projects .board__row").nth(1).locator(".board__status")).toContainText("Boarding soon");
  await expect(page.locator("#contact .gate__lead")).toContainText("I reply within two working days.");
});
