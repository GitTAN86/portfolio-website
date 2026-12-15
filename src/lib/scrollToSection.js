// Sections animate in with a transform (see .scroll-section in globals.css),
// so the browser's own anchor jump aims at their shifted position and
// overshoots. Scroll to the untransformed layout position instead.

const layoutTop = (element) => {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
};

const headerHeight = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;

// Late content or a page re-measure can move the target, or cancel a smooth
// scroll, while it is under way. Once scrolling settles, aim again (a few
// times at most) unless the visitor has taken over.
const MAX_CORRECTIONS = 3;
const SETTLE_MS = 180;
const GIVE_UP_MS = 6000;
let stopWatching = null;

const keepAiming = (aim, behavior) => {
  stopWatching?.();
  let corrections = 0;
  let timer = 0;
  const started = Date.now();
  const stop = () => {
    clearTimeout(timer);
    clearTimeout(giveUp);
    window.removeEventListener("scroll", onScroll);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((type) => window.removeEventListener(type, stop));
    if (stopWatching === stop) stopWatching = null;
  };
  const check = () => {
    const top = aim();
    if (Math.abs(window.scrollY - top) <= 2 || corrections >= MAX_CORRECTIONS || Date.now() - started > GIVE_UP_MS) return stop();
    corrections += 1;
    window.scrollTo({ top, behavior });
    timer = setTimeout(check, SETTLE_MS * 4);
  };
  const onScroll = () => {
    clearTimeout(timer);
    timer = setTimeout(check, SETTLE_MS);
  };
  const giveUp = setTimeout(stop, GIVE_UP_MS);
  window.addEventListener("scroll", onScroll, { passive: true });
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((type) => window.addEventListener(type, stop, { passive: true }));
  timer = setTimeout(check, SETTLE_MS * 4);
  stopWatching = stop;
};

export const scrollToSection = (event, id) => {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The Journey starts with the hero: "home" is the very top of the page.
  const home = id === "journey";
  if (home) window.dispatchEvent(new CustomEvent("journey-home"));
  const behavior = reduceMotion ? "auto" : "smooth";
  const aim = () => {
    if (home) return 0;
    const current = document.getElementById(id) || target;
    return Math.min(
      Math.max(0, layoutTop(current) - headerHeight()),
      document.documentElement.scrollHeight - window.innerHeight
    );
  };
  window.scrollTo({ top: aim(), behavior });
  keepAiming(aim, behavior);
  // Keyboard focus moves with the view, so the next Tab continues from the
  // section, not from the menu at the top of the page.
  const focusTarget = home ? document.getElementById("main-content") || target : target;
  if (!focusTarget.hasAttribute("tabindex")) focusTarget.setAttribute("tabindex", "-1");
  focusTarget.focus({ preventScroll: true });
  history.pushState(null, "", `#${id}`);
};
