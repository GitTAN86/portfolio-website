"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { PassportPage, passportSections } from "./PassportPages";

// A quarter screen of scrolling before the first turn and after the last,
// so each spread can be read before it turns.
const HOLD = 0.25;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const headerHeight = () =>
  parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      "--header-height",
    ),
  ) || 0;

/**
 * About and Skills as one passport. While the visitor scrolls past it, the
 * open book stays on screen and the scroll turns its pages: leaves turning
 * at the spine on wide screens, single pages like a booklet on phones. It is
 * never scroll-jacked: the scroll position simply decides how far each leaf
 * has turned, and scrolling on leaves the passport. Without scripts, or with
 * reduced motion, the pages are laid out one after another.
 */
// Where each unit of a measured page sits, relative to the page's top.
const unitBoxes = (page) => {
  const pageTop = page.getBoundingClientRect().top;
  return Array.from(page.querySelectorAll("[data-unit]")).map((element) => {
    const rects = element.getClientRects();
    const first = rects[0] || element.getBoundingClientRect();
    const last = rects[rects.length - 1] || first;
    return {
      index: Number(element.dataset.unit),
      top: first.top - pageTop,
      bottom: last.bottom - pageTop,
    };
  });
};

// Units that share a line of a grid or a row of stamps move together.
const rowsOf = (boxes, grouped) => {
  const rows = [];
  boxes
    .sort((a, b) => a.index - b.index)
    .forEach((box) => {
      const row = rows[rows.length - 1];
      if (grouped && row && Math.abs(box.top - row.top) < 2)
        row.bottom = Math.max(row.bottom, box.bottom);
      else rows.push({ first: box.index, top: box.top, bottom: box.bottom });
    });
  return rows;
};

// Splits a section's units over pages of the given height.
const paginateSection = (page, kind, unitCount, pageHeight, slack) => {
  const paddingBottom = parseFloat(getComputedStyle(page).paddingBottom) || 0;
  const rows = rowsOf(unitBoxes(page), kind === "visas" || kind === "entry");
  if (rows.length === 0) return [{ from: 0, to: unitCount }];
  const headTop = rows[0].top;
  const limit = pageHeight - paddingBottom - slack;
  const pages = [];
  let from = rows[0].first;
  let start = rows[0].top;
  rows.forEach((row) => {
    if (row.first !== from && headTop + (row.bottom - start) > limit) {
      pages.push({ from, to: row.first });
      from = row.first;
      start = row.top;
    }
  });
  pages.push({ from, to: unitCount });
  // No lone last row: a record page holding one entry takes one more from
  // the page before (which then holds one fewer, so both still fit).
  if (kind === "record" && pages.length > 1) {
    const last = pages[pages.length - 1];
    const before = pages[pages.length - 2];
    if (last.to - last.from === 1 && before.to - before.from >= 3) {
      before.to -= 1;
      last.from -= 1;
    }
  }
  return pages;
};

const MAX_FIXES = 4;

// On phones a page only moves in the middle of its scroll: it holds still
// for this share of the screen before and after the slide.
const SLIDE_FROM = 0.3;

// One page at a time on phones, and on any screen too short for a spread
// (a phone on its side): the page is then wide enough to hold real content.
const SINGLE_PAGE = "(max-width: 767px), (max-height: 500px)";

/**
 * About and Skills as one passport. While the visitor scrolls past it, the
 * open book stays on screen and the scroll turns its pages: leaves turning
 * at the spine on wide screens, single pages like a booklet on phones. It is
 * never scroll-jacked: the scroll position simply decides how far each leaf
 * has turned, and scrolling on leaves the passport. A page never scrolls
 * inside: what does not fit continues on the next page. Without scripts, or
 * with reduced motion, each section is one page and they follow one another.
 */
export default function PinnedPassport({ data, locale }) {
  const sectionRef = useRef(null);
  const measureRef = useRef(null);
  // The page being read ({ section, from }), kept while scrolling and frozen
  // during a resize, so the reader lands on the same page afterwards.
  const anchorRef = useRef(null);
  const frozenRef = useRef(false);
  const labels = journeyLabels(locale);
  const showAbout = data.sectionVisibility?.about !== false;
  const showSkills = data.sectionVisibility?.skills !== false;

  const sections = useMemo(
    () => passportSections(data, locale, { showAbout, showSkills }),
    [data, locale, showAbout, showSkills],
  );
  const signature =
    sections
      .map((section) => `${section.key}:${section.units.length}`)
      .join("|") + `|${locale}`;

  const [measuring, setMeasuring] = useState(false);
  // Two pages side by side (wide screens) or one at a time (phones).
  const [spread, setSpread] = useState(true);
  const [layout, setLayout] = useState(null);
  // Bumped to split again after a laid-out page was found to overflow.
  const [pass, setPass] = useState(0);
  const split = layout && layout.signature === signature ? layout.pages : null;
  const pages =
    split ||
    sections.map((section, index) => ({
      section: index,
      from: 0,
      to: section.units.length,
    }));

  const seen = new Set();
  const isSkills = (section) =>
    section.group === "visas" || section.group === "entry";
  const pageList = [];
  pages.forEach((page) => {
    const section = sections[page.section];
    // On wide screens Skills opens a fresh spread, like a new section of a
    // real passport: an empty page fills the gap when needed.
    if (
      measuring &&
      spread &&
      isSkills(section) &&
      !seen.has("visas") &&
      !seen.has("entry") &&
      pageList.length % 2 === 1
    ) {
      pageList.push({ key: "blank", blank: true });
    }
    const first = page.from === 0 && !seen.has(section.group);
    seen.add(section.group);
    pageList.push({
      ...page,
      key: `${section.key}-${page.from}`,
      sectionData: section,
      first,
    });
  });
  const skillsIndex = pageList.findIndex(
    (page) => !page.blank && isSkills(page.sectionData),
  );
  const pageCount = pageList.length;
  const pageKeys = pageList.map((page) => page.key).join(",");

  // After a resize has been laid out, scroll to the spread that now holds
  // the page the reader was on.
  const restoreAnchor = (section) => {
    const anchor = anchorRef.current;
    if (!frozenRef.current || !anchor) {
      frozenRef.current = false;
      return;
    }
    requestAnimationFrame(() => {
      const faces = Array.from(section.querySelectorAll(".passport-book__face"));
      const index = faces.findIndex(
        (face) => face.dataset.section === anchor.section && Number(face.dataset.from) <= anchor.from && anchor.from < Number(face.dataset.to)
      );
      if (index >= 0) {
        const single = section.dataset.mode === "single";
        const unit = single ? index : Math.floor(index / 2);
        const stage = section.querySelector(".passport-book__stage");
        const top = section.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + (HOLD + unit) * (stage.offsetHeight || window.innerHeight), behavior: "instant" });
      }
      frozenRef.current = false;
    });
  };

  // Turning: pins the book and turns the leaves with the scroll.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || pageCount === 0) return;
    const stage = section.querySelector(".passport-book__stage");
    const faces = Array.from(section.querySelectorAll(".passport-book__face"));
    const leaves = Array.from(section.querySelectorAll(".passport-book__leaf"));
    const aboutMark = section.querySelector("#about");
    const skillsMark = section.querySelector("#skills");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia(SINGLE_PAGE);
    let frame = 0;

    const layoutBook = () => {
      const single = narrow.matches;
      const units = single ? pageCount : Math.ceil(pageCount / 2);
      const skillsUnit =
        skillsIndex < 0
          ? -1
          : single
            ? skillsIndex
            : Math.floor(skillsIndex / 2);
      section.dataset.units = String(units);
      section.dataset.mode = single ? "single" : "spread";
      if (skillsUnit >= 0) section.dataset.skillsUnit = String(skillsUnit);
      section.style.setProperty("--units", String(units));
      if (reduce.matches) delete section.dataset.pinned;
      else section.dataset.pinned = "true";
      return { single, units, skillsUnit };
    };

    let state = layoutBook();

    const update = () => {
      frame = 0;
      const { single, units, skillsUnit } = state;
      const pinned = section.dataset.pinned === "true";
      const stageHeight = stage.offsetHeight || window.innerHeight;
      const rect = section.getBoundingClientRect();
      const progress = pinned
        ? clamp(-rect.top / stageHeight - HOLD, 0, Math.max(0, units - 1))
        : 0;
      section.dataset.spread = String(Math.round(progress));

      if (!frozenRef.current) {
        const reading = pinned && rect.top <= 1 && rect.bottom >= window.innerHeight - 1;
        if (!reading) anchorRef.current = null;
        else {
          const spread = Math.round(progress);
          const candidates = single ? [spread] : [spread * 2, spread * 2 + 1];
          const face = candidates.map((i) => faces[i]).find((f) => f && f.dataset.from !== undefined);
          anchorRef.current = face ? { section: face.dataset.section, from: Number(face.dataset.from) } : null;
        }
      }

      if (pinned && single) {
        faces.forEach((face, index) => {
          // Phones: each page rests for most of its screen of scrolling and
          // slides away in the short window between, so wherever the scroll
          // stops the reader sees one whole page, never two half-turned ones.
          const raw =
            index < faces.length - 1 ? clamp(progress - index, 0, 1) : 0;
          const turned = clamp((raw - SLIDE_FROM) / (1 - 2 * SLIDE_FROM), 0, 1);
          face.style.setProperty("--t", turned.toFixed(4));
          face.style.zIndex = String(faces.length - index + 10);
          // Fades as it slides; fully gone pages stay transparent, not
          // hidden, so screen readers still read them.
          face.style.opacity = turned > 0 ? Math.max(0, 1 - turned * 1.8).toFixed(3) : "";
        });
        leaves.forEach((leaf) => leaf.style.removeProperty("--t"));
      } else {
        faces.forEach((face) => {
          face.style.removeProperty("--t");
          face.style.zIndex = "";
          face.style.opacity = "";
        });
        leaves.forEach((leaf, index) => {
          const turned = pinned ? clamp(progress - index, 0, 1) : 0;
          leaf.style.setProperty("--t", turned.toFixed(4));
          // Unturned leaves stack on the right with the next one on top;
          // turned leaves stack on the left with the latest on top.
          leaf.style.zIndex = String(turned < 0.5 ? 100 - index : 200 + index);
          // Only the side facing the reader is drawn (see above).
          const front = leaf.querySelector(".passport-book__face--front");
          const back = leaf.querySelector(".passport-book__face--back");
          if (front) front.style.opacity = pinned && turned >= 0.5 ? "0" : "";
          if (back) back.style.opacity = pinned && turned < 0.5 ? "0" : "";
        });
      }

      // Where the menu's About and Skills links land.
      const header = headerHeight();
      if (pinned) {
        if (aboutMark) aboutMark.style.top = `${HOLD * stageHeight + header}px`;
        if (skillsMark)
          skillsMark.style.top = `${(HOLD + Math.max(0, skillsUnit)) * stageHeight + header}px`;
      } else {
        if (aboutMark) aboutMark.style.top = "0px";
        const firstSkills = faces[skillsIndex];
        if (skillsMark && firstSkills)
          skillsMark.style.top = `${firstSkills.getBoundingClientRect().top - rect.top}px`;
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    let lastWidth = window.innerWidth;
    const relayout = () => {
      // A new width (resize, rotation) repaginates: keep the page being read.
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        if (anchorRef.current) frozenRef.current = true;
      }
      state = layoutBook();
      schedule();
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", relayout);
    reduce.addEventListener?.("change", relayout);
    narrow.addEventListener?.("change", relayout);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", relayout);
      reduce.removeEventListener?.("change", relayout);
      narrow.removeEventListener?.("change", relayout);
    };
  }, [pageCount, skillsIndex, pageKeys]);

  // Pagination: measure every unit in a hidden copy at the size of a page,
  // then split each section over as many pages as it needs.
  const slackRef = useRef({});
  const fixesRef = useRef(0);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let timer = 0;

    const run = () => {
      if (cancelled) return;
      if (reduce.matches) {
        setMeasuring(false);
        setLayout(null);
        section.dataset.paginated = "true";
        return;
      }
      const measure = measureRef.current;
      measure?.style.setProperty("top", `${section.offsetTop}px`);
      const face = section.querySelector(".passport-book__face");
      if (!measure || !face) {
        setMeasuring(true);
        return;
      }
      const width = face.clientWidth;
      const height = face.clientHeight;
      if (!width || !height) return;
      measure.style.width = `${width}px`;
      const next = [];
      sections.forEach((data, index) => {
        const page = measure.querySelector(
          `[data-section="${index}"] .passport-page`,
        );
        const parts = page
          ? paginateSection(
              page,
              data.kind,
              data.units.length,
              height,
              slackRef.current[data.key] || 0,
            )
          : [{ from: 0, to: data.units.length }];
        parts.forEach((part) => next.push({ section: index, ...part }));
      });
      setLayout((previous) => {
        const same =
          previous &&
          previous.signature === signature &&
          previous.pages.length === next.length &&
          previous.pages.every(
            (page, i) =>
              page.section === next[i].section && page.from === next[i].from,
          );
        return same
          ? { ...previous, checked: Date.now() }
          : { signature, pages: next, checked: Date.now() };
      });
    };

    const later = () => {
      setSpread(!window.matchMedia(SINGLE_PAGE).matches);
      clearTimeout(timer);
      fixesRef.current = 0;
      timer = setTimeout(run, 150);
    };

    setMeasuring(!reduce.matches);
    setSpread(!window.matchMedia(SINGLE_PAGE).matches);
    delete section.dataset.paginated;
    if (document.fonts?.ready)
      document.fonts.ready.then(() => requestAnimationFrame(run));
    else requestAnimationFrame(run);
    window.addEventListener("resize", later);
    reduce.addEventListener?.("change", later);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("resize", later);
      reduce.removeEventListener?.("change", later);
    };
  }, [signature, sections, measuring, pass]);

  // New content starts with a clean slate.
  useEffect(() => {
    slackRef.current = {};
    fixesRef.current = 0;
  }, [signature]);

  // Check the laid-out pages: one that still overflows (wrapping differs a
  // little on a fresh page) is split again with a little more room kept free.
  useEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      !layout ||
      layout.signature !== signature ||
      section.dataset.pinned !== "true"
    )
      return;
    const frame = requestAnimationFrame(() => {
      let fixed = false;
      section.querySelectorAll(".passport-book__face").forEach((face) => {
        const page = face.querySelector(".passport-page");
        const over = page ? page.scrollHeight - page.clientHeight : 0;
        if (over > 1) {
          const key = face.dataset.section;
          slackRef.current[key] = (slackRef.current[key] || 0) + over + 6;
          fixed = true;
        }
      });
      if (fixed && fixesRef.current < MAX_FIXES) {
        fixesRef.current += 1;
        setPass((value) => value + 1);
      } else {
        section.dataset.paginated = "true";
        restoreAnchor(section);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [layout, signature]);

  if (pageCount === 0) return null;

  // Page 0 lies on the left; then leaves of two pages (front on the right,
  // back on the left once turned); an even last page lies on the right.
  const render = (index, side) => {
    const page = pageList[index];
    if (page.blank) {
      return (
        <div
          key={page.key}
          className={`passport-book__face passport-book__face--${side}`}
          data-page="blank"
          data-section="blank"
        >
          <div
            className="passport-page passport-page--blank"
            aria-hidden="true"
          >
            <span className="passport-page__number">{index + 2}</span>
          </div>
        </div>
      );
    }
    return (
      <div
        key={page.key}
        className={`passport-book__face passport-book__face--${side}`}
        data-page={page.sectionData.group}
        data-section={page.sectionData.key}
        data-from={page.from}
        data-to={page.to}
      >
        <PassportPage
          section={page.sectionData}
          from={page.from}
          to={page.to}
          first={page.first}
          number={index + 2}
          labels={labels}
        />
      </div>
    );
  };
  const items = [render(0, "left")];
  let index = 1;
  for (; index < pageCount - 1; index += 2) {
    items.push(
      <div key={`leaf-${pageList[index].key}`} className="passport-book__leaf">
        {render(index, "front")}
        {render(index + 1, "back")}
      </div>,
    );
  }
  if (index === pageCount - 1) items.push(render(index, "right"));

  return (
    <>
      <section
        id="passport"
        ref={sectionRef}
        className="passport-book"
        aria-label={labels.passportTitle}
      >
        {showAbout && (
          <span id="about" className="passport-book__mark" aria-hidden="true" />
        )}
        {showSkills && (
          <span
            id="skills"
            className="passport-book__mark"
            aria-hidden="true"
          />
        )}
        <div className="passport-book__stage">
          <div className="passport-book__book">{items}</div>
        </div>
      </section>
      {measuring && (
        <div
          ref={measureRef}
          className="passport-book__measure"
          aria-hidden="true"
          inert
        >
          {sections.map((section, i) => (
            <div key={section.key} data-section={i}>
              <PassportPage section={section} labels={labels} first mark />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
