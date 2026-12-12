// Shared helpers for the Journey fix tests (rounds 1–7).

export const BLOCKED = /firestore\.googleapis\.com|firebasestorage\.googleapis\.com|identitytoolkit|securetoken|api\.emailjs\.com/;

export const blockFirebase = (page) => page.route(BLOCKED, (route) => route.abort());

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

export const waitForStage = (page) => page.locator(".journey-stage").waitFor({ state: "attached" });
