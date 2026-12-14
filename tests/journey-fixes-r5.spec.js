import { test, expect } from "@playwright/test";
import { BLOCKED, blockFirebase, centreChapter, nextFrames, waitForScrollEnd, waitForStage } from "./helpers/journey.js";

// Round 5: the chapter rail (findings 4.1–4.7).
const rail = (page) => page.locator(".journey-rail__button");

const dotCentres = (page) =>
  rail(page).evaluateAll((buttons) =>
    buttons.map((button) => {
      const box = button.querySelector(".journey-rail__dot").getBoundingClientRect();
      return [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)];
    })
  );

const goTo = async (page, index) => {
  await rail(page).nth(index).click();
  await waitForScrollEnd(page);
  await nextFrames(page, 6);
  await page.mouse.move(5, 400); // away from the rail, so no label shows on hover
  await page.waitForTimeout(450);
};

test("4.1 rail buttons never move", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the vertical rail");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const positions = [];
  for (const index of [0, 1, 4]) {
    await goTo(page, index);
    positions.push(await dotCentres(page));
  }
  await rail(page).nth(3).hover();
  await page.waitForTimeout(450);
  positions.push(await dotCentres(page));
  await page.keyboard.press("Tab");
  await page.waitForTimeout(450);
  positions.push(await dotCentres(page));
  await goTo(page, 7);
  positions.push(await dotCentres(page));
  // Never sideways; and not up or down while the Journey is pinned (at the
  // last stop the Journey ends and the rail scrolls away with the page).
  const first = positions[0];
  positions.forEach((set, n) => {
    set.forEach(([x, y], i) => {
      expect(Math.abs(x - first[i][0]), `dot ${i} x`).toBeLessThanOrEqual(1);
      if (n !== positions.length - 1) expect(Math.abs(y - first[i][1]), `dot ${i} y`).toBeLessThanOrEqual(1);
    });
  });
});

test("4.2 long names wrap instead of being cut", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "labels show on the vertical rail");
  const { DEFAULT_JOURNEY } = await import("../src/lib/journey/defaults.js");
  const journey = JSON.parse(JSON.stringify(DEFAULT_JOURNEY));
  journey.stops[2].title = { en: "A deliberately long chapter title of sixty characters ok" };
  await page.route(BLOCKED, (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ fields: { journey: { stringValue: JSON.stringify(journey) } } }) });
    }
    return route.abort();
  });
  await page.goto("/");
  await waitForStage(page);
  for (const index of [2, 4]) {
    await goTo(page, index);
    const label = rail(page).nth(index).locator(".journey-rail__label");
    const fit = await label.evaluate((element) => {
      const line = parseFloat(getComputedStyle(element).lineHeight) || 18;
      return { over: element.scrollWidth - element.clientWidth, lines: Math.round(element.getBoundingClientRect().height / line), text: element.textContent };
    });
    expect(fit.over, fit.text).toBeLessThanOrEqual(1);
    expect(fit.lines, fit.text).toBeLessThanOrEqual(2);
  }
});

test("4.3 one label at a time, also during a jump", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "labels show on the vertical rail");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await goTo(page, 3);
  await rail(page).nth(1).click();
  await page.mouse.move(5, 400);
  const most = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let max = 0;
        const start = performance.now();
        const tick = () => {
          const shown = Array.from(document.querySelectorAll(".journey-rail__label")).filter(
            (label) => parseFloat(getComputedStyle(label).opacity) > 0.1 && label.textContent.trim()
          ).length;
          max = Math.max(max, shown);
          if (performance.now() - start < 700) requestAnimationFrame(tick);
          else resolve(max);
        };
        tick();
      })
  );
  expect(most).toBeLessThanOrEqual(1);
});

test("4.4 the phone rail never covers chapter text", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "phone strip");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  for (const id of ["chalus", "msc", "sap", "europe"]) {
    await centreChapter(page, id);
    await nextFrames(page, 4);
    const [railBottom, textTop] = await page.evaluate((stopId) => {
      const strip = document.querySelector(".journey-rail ol").getBoundingClientRect();
      const panel = document.querySelector(`.journey-chapter[data-stop-id="${stopId}"] .journey-chapter__panel`).getBoundingClientRect();
      return [strip.bottom, panel.top];
    }, id);
    expect(textTop, id).toBeGreaterThanOrEqual(railBottom);
  }
});

for (const width of [360, 320]) {
  test(`4.5 phone rail targets are big enough and never overlap at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phone strip");
    await page.setViewportSize({ width, height: 740 });
    await blockFirebase(page);
    await page.goto("/");
    await waitForStage(page);
    const boxes = await rail(page).evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, width: r.width, height: r.height })));
    const minWidth = width >= 360 ? 44 : 38;
    for (const box of boxes) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(minWidth);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
    }
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].left).toBeGreaterThanOrEqual(boxes[i - 1].right - 0.5);
  });
}

test("4.6 switching to Persian moves the globe to its side at once", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "language menu on desktop");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await goTo(page, 3);
  const discX = () => page.locator(".journey-globe").evaluate((canvas) => Number((canvas.dataset.disc || "0").split(",")[0]));
  const width = await page.evaluate(() => innerWidth);
  const before = await discX();
  await page.locator(".site-header select").first().selectOption("fa");
  await page.waitForTimeout(1500);
  const after = await discX();
  // The globe moves to the other half of the screen (mirrored layout).
  expect(Math.sign(before - width / 2)).not.toBe(Math.sign(after - width / 2));
  // The active label stays fully on screen.
  const label = await rail(page).nth(3).locator(".journey-rail__label").boundingBox();
  expect(label.x).toBeGreaterThanOrEqual(0);
  expect(label.x + label.width).toBeLessThanOrEqual(width);
});

test("4.7 every rail button has a fixed name", async ({ page }) => {
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  const names = await rail(page).evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-label")));
  expect(names[0]).toBeTruthy();
  names.slice(1).forEach((name, i) => expect(name).toMatch(new RegExp(`^Chapter ${i + 1}: .+`)));
});

test("4.3 hovering a stop shows its name even while another has keyboard focus", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "labels show on the vertical rail");
  await blockFirebase(page);
  await page.goto("/");
  await waitForStage(page);
  await rail(page).nth(4).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await rail(page).nth(2).hover();
  await page.waitForTimeout(400);
  const shown = await rail(page).locator(".journey-rail__label").evaluateAll((labels) =>
    labels.map((label, i) => [i, parseFloat(getComputedStyle(label).opacity)]).filter(([, o]) => o > 0.5).map(([i]) => i)
  );
  expect(shown).toEqual([2]);
});
