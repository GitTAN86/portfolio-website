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

export const scrollToSection = (event, id) => {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The Journey starts with the hero: "home" is the very top of the page.
  const home = id === "journey";
  if (home) window.dispatchEvent(new CustomEvent("journey-home"));
  window.scrollTo({
    top: home ? 0 : Math.max(0, layoutTop(target) - headerHeight()),
    behavior: reduceMotion ? "auto" : "smooth",
  });
  history.pushState(null, "", `#${id}`);
};
