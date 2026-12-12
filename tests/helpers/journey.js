// Shared helpers for the Journey fix tests (rounds 1–7).

export const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

// Runs against `npm run dev` set PW_DEV_SERVER=1. The dev server only starts
// when it can reach the CMS, so nothing is blocked there except email; the
// visit counter is told this browser was already counted, so test runs
// never add visits to the owner's statistics.
export const blockFirebase = async (page) => {
  if (!process.env.PW_DEV_SERVER) return page.route(BLOCKED, (route) => route.abort());
  await page.addInitScript(() => sessionStorage.setItem("visitTracked", "true"));
  return page.route(/api\.emailjs\.com/, (route) => route.abort());
};

export const nextFrames = (page, count = 2) =>
  page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const step = (left) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    count
  );

// Puts a section's layout top (ignoring its reveal transform) at the header line.
export const scrollToSection = async (page, id) => {
  await page.evaluate((target) => {
    let top = 0;
    for (let node = document.getElementById(target); node; node = node.offsetParent) top += node.offsetTop;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
    window.scrollTo({ top: Math.max(0, top - header), behavior: "instant" });
  }, id);
  await nextFrames(page, 3);
};

// Visible area (px²) where a Journey layer covers a section, inside the viewport.
export const overlapWith = (page, layerSelector, sectionId) =>
  page.evaluate(
    ({ layerSelector, sectionId }) => {
      const clip = (rect) => ({
        left: Math.max(rect.left, 0),
        right: Math.min(rect.right, innerWidth),
        top: Math.max(rect.top, 0),
        bottom: Math.min(rect.bottom, innerHeight),
      });
      const section = clip(document.getElementById(sectionId).getBoundingClientRect());
      let total = 0;
      for (const element of document.querySelectorAll(layerSelector)) {
        const style = getComputedStyle(element);
        if (style.visibility === "hidden" || style.display === "none") continue;
        let faded = false;
        for (let node = element; node; node = node.parentElement) {
          if (parseFloat(getComputedStyle(node).opacity) < 0.05) faded = true;
        }
        if (faded) continue;
        const layer = clip(element.getBoundingClientRect());
        const width = Math.min(layer.right, section.right) - Math.max(layer.left, section.left);
        const height = Math.min(layer.bottom, section.bottom) - Math.max(layer.top, section.top);
        if (width > 1 && height > 1) total += width * height;
      }
      return total;
    },
    { layerSelector, sectionId }
  );

export const openChapter = async (page, index) => {
  await page.locator(".journey-rail__button").nth(index).click();
  await page.locator("#journey[data-card-open]").waitFor();
};

// The stage is in the first (static) HTML; wait until React runs the Journey.
export const waitForStage = async (page) => {
  await page.locator("#journey[data-ready]").waitFor({ state: "attached", timeout: 60000 });
  await page.locator(".journey-stage").waitFor({ state: "attached" });
};

export const openNavIfCollapsed = async (page) => {
  const toggle = page.locator(".site-header__toggle");
  if (!(await toggle.isVisible())) return;
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
};

// The chapter crossing the middle of the screen, the way a reader sees it:
// above the first chapter counts as the first, a gap counts as the one above.
export const middleChapterIndex = (page) =>
  page.evaluate(() => {
    const chapters = Array.from(document.querySelectorAll("#journey .journey-chapter"));
    const middle = innerHeight / 2;
    let index = 0;
    chapters.forEach((chapter, i) => {
      if (chapter.getBoundingClientRect().top <= middle) index = i;
    });
    return index;
  });

// Waits until no Journey trip is under way and the page has stopped
// scrolling for `quiet` ms (a slow machine may start a smooth scroll late).
export const waitForScrollEnd = async (page, quiet = 400, timeout = 8000) => {
  await page
    .locator("#journey:not([data-travelling])")
    .waitFor({ state: "attached", timeout })
    .catch(() => {});
  const start = Date.now();
  let last = await page.evaluate(() => scrollY);
  let still = 0;
  while (Date.now() - start < timeout) {
    await page.waitForTimeout(100);
    const now = await page.evaluate(() => scrollY);
    still = now === last ? still + 100 : 0;
    last = now;
    if (still >= quiet) return;
  }
};

// Instantly centres a chapter on screen, like a reader scrolling to it.
export const centreChapter = async (page, stopId) => {
  await page.evaluate((id) => {
    const item = document.querySelector(`#journey .journey-chapter[data-stop-id="${id}"]`);
    const rect = item.getBoundingClientRect();
    window.scrollTo({ top: scrollY + rect.top + Math.min(rect.height, innerHeight) / 2 - innerHeight / 2 + 1, behavior: "instant" });
  }, stopId);
  await nextFrames(page, 4);
};

export const inMiddle = (page, selector) =>
  page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.top <= innerHeight / 2 && rect.bottom >= innerHeight / 2;
  }, selector);

// Serves the CMS document late (like a slow network), with longer chapter
// texts so the page changes height under the visitor when it arrives.
export const serveLateCms = async (page, delayMs = 900) => {
  const { DEFAULT_JOURNEY } = await import("../../src/lib/journey/defaults.js");
  const journey = JSON.parse(JSON.stringify(DEFAULT_JOURNEY));
  journey.stops.forEach((stop) => {
    if (stop.summary?.en) stop.summary.en = `${stop.summary.en} ${stop.summary.en}`;
  });
  await page.route(BLOCKED, async (route) => {
    const request = route.request();
    if (request.method() === "GET" && /firestore\.googleapis\.com.*content\/main/.test(request.url())) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ fields: { journey: { stringValue: JSON.stringify(journey) } } }),
      });
    }
    return route.abort();
  });
};
