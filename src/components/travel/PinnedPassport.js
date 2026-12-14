"use client";

import { useEffect, useRef } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { EntryPage, HolderPage, RecordPage, VisasPage } from "./PassportPages";

// A quarter screen of scrolling before the first turn and after the last,
// so each spread can be read before it turns.
const HOLD = 0.25;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const headerHeight = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;

/**
 * About and Skills as one passport. While the visitor scrolls past it, the
 * open book stays on screen and the scroll turns its pages: leaves turning
 * at the spine on wide screens, single pages like a booklet on phones. It is
 * never scroll-jacked: the scroll position simply decides how far each leaf
 * has turned, and scrolling on leaves the passport. Without scripts, or with
 * reduced motion, the pages are laid out one after another.
 */
export default function PinnedPassport({ data, locale }) {
  const sectionRef = useRef(null);
  const labels = journeyLabels(locale);
  const showAbout = data.sectionVisibility?.about !== false;
  const showSkills = data.sectionVisibility?.skills !== false;

  const pages = [];
  if (showAbout) {
    pages.push({ key: "holder", Page: HolderPage });
    pages.push({ key: "record", Page: RecordPage });
  }
  if (showSkills) {
    pages.push({ key: "visas", Page: VisasPage });
    pages.push({ key: "entry", Page: EntryPage });
  }
  const skillsIndex = pages.findIndex((page) => page.key === "visas");
  const pageCount = pages.length;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || pageCount === 0) return;
    const stage = section.querySelector(".passport-book__stage");
    const faces = Array.from(section.querySelectorAll(".passport-book__face"));
    const leaves = Array.from(section.querySelectorAll(".passport-book__leaf"));
    const aboutMark = section.querySelector("#about");
    const skillsMark = section.querySelector("#skills");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 767px)");
    let frame = 0;

    const layout = () => {
      const single = narrow.matches;
      const units = single ? pageCount : Math.ceil(pageCount / 2);
      const skillsUnit = skillsIndex < 0 ? -1 : single ? skillsIndex : Math.floor(skillsIndex / 2);
      section.dataset.units = String(units);
      section.dataset.mode = single ? "single" : "spread";
      if (skillsUnit >= 0) section.dataset.skillsUnit = String(skillsUnit);
      section.style.setProperty("--units", String(units));
      if (reduce.matches) delete section.dataset.pinned;
      else section.dataset.pinned = "true";
      // A pinned page can scroll on its own, so keyboard users must be able
      // to reach it.
      section.querySelectorAll(".passport-page").forEach((page) => {
        if (reduce.matches) page.removeAttribute("tabindex");
        else page.tabIndex = 0;
      });
      return { single, units, skillsUnit };
    };

    let state = layout();

    const update = () => {
      frame = 0;
      const { single, units, skillsUnit } = state;
      const pinned = section.dataset.pinned === "true";
      const stageHeight = stage.offsetHeight || window.innerHeight;
      const rect = section.getBoundingClientRect();
      const progress = pinned ? clamp(-rect.top / stageHeight - HOLD, 0, units - 1) : 0;
      section.dataset.spread = String(Math.round(progress));

      if (pinned && single) {
        faces.forEach((face, index) => {
          const turned = index < faces.length - 1 ? clamp(progress - index, 0, 1) : 0;
          face.style.setProperty("--t", turned.toFixed(4));
          face.style.zIndex = String(faces.length - index + 10);
        });
        leaves.forEach((leaf) => leaf.style.removeProperty("--t"));
      } else {
        faces.forEach((face) => {
          face.style.removeProperty("--t");
          face.style.zIndex = "";
        });
        leaves.forEach((leaf, index) => {
          const turned = pinned ? clamp(progress - index, 0, 1) : 0;
          leaf.style.setProperty("--t", turned.toFixed(4));
          // Unturned leaves stack on the right with the next one on top;
          // turned leaves stack on the left with the latest on top.
          leaf.style.zIndex = String(turned < 0.5 ? 100 - index : 200 + index);
        });
      }

      // Where the menu's About and Skills links land.
      const header = headerHeight();
      if (pinned) {
        if (aboutMark) aboutMark.style.top = `${HOLD * stageHeight + header}px`;
        if (skillsMark) skillsMark.style.top = `${(HOLD + skillsUnit) * stageHeight + header}px`;
      } else {
        if (aboutMark) aboutMark.style.top = "0px";
        const visas = section.querySelector(`[data-page="visas"]`);
        if (skillsMark && visas) skillsMark.style.top = `${visas.getBoundingClientRect().top - rect.top}px`;
      }
    };

    // Keyboard focus landing on a page that is not on screen turns the book
    // to it.
    const onFocus = (event) => {
      if (section.dataset.pinned !== "true") return;
      const face = event.target.closest?.(".passport-book__face");
      const index = faces.indexOf(face);
      if (index < 0) return;
      const unit = state.single ? index : Math.floor(index / 2);
      if (Number(section.dataset.spread) === unit) return;
      const stageHeight = stage.offsetHeight || window.innerHeight;
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (HOLD + unit) * stageHeight, behavior: reduce.matches ? "auto" : "smooth" });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const relayout = () => {
      state = layout();
      schedule();
    };

    update();
    section.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", relayout);
    reduce.addEventListener?.("change", relayout);
    narrow.addEventListener?.("change", relayout);
    return () => {
      cancelAnimationFrame(frame);
      section.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", relayout);
      reduce.removeEventListener?.("change", relayout);
      narrow.removeEventListener?.("change", relayout);
    };
  }, [pageCount, skillsIndex]);

  if (pageCount === 0) return null;

  // Page 0 lies on the left; then leaves of two pages (front on the right,
  // back on the left once turned); an even last page lies on the right.
  const render = (index, side) => {
    const { key, Page } = pages[index];
    return (
      <div key={key} className={`passport-book__face passport-book__face--${side}`} data-page={key}>
        <Page data={data} locale={locale} labels={labels} number={index + 2} />
      </div>
    );
  };
  const items = [render(0, "left")];
  let index = 1;
  for (; index < pageCount - 1; index += 2) {
    items.push(
      <div key={`leaf-${index}`} className="passport-book__leaf">
        {render(index, "front")}
        {render(index + 1, "back")}
      </div>
    );
  }
  if (index === pageCount - 1) items.push(render(index, "right"));

  return (
    <section id="passport" ref={sectionRef} className="passport-book" aria-label={labels.passportTitle}>
      {showAbout && <span id="about" className="passport-book__mark" aria-hidden="true" />}
      {showSkills && <span id="skills" className="passport-book__mark" aria-hidden="true" />}
      <div className="passport-book__stage">
        <div className="passport-book__book">{items}</div>
      </div>
    </section>
  );
}
