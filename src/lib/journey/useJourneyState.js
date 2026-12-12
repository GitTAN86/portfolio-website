"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { initialJourneyState, journeyReducer } from "./journeyState";

const STORAGE_KEY = "journey-stop";
const SCROLL_KEYS = new Set(["PageUp", "PageDown", "Home", "End", " ", "ArrowUp", "ArrowDown"]);
const LOWER_SECTIONS = ["about", "skills", "projects", "contact"];
// A visitor's own input within this window means "don't move the page for them".
const RECENT_INPUT_MS = 500;
// Safety net only: a travel that never reports its end still ends.
const MAX_TRAVEL_MS = 4000;
// A trip the page itself interrupts (a re-measure, content arriving) is
// resumed this many times before it gives up.
const MAX_RESUMES = 3;
// How often a trip checks it is still moving.
const WATCH_MS = 250;
const NO_TRAVEL = { top: null, timer: null, watch: null, lastY: null, index: null, resumes: 0 };

const stopTimers = (travel) => {
  clearTimeout(travel.timer);
  clearInterval(travel.watch);
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const headerHeight = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;

const layoutTop = (element) => {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
};

/**
 * Connects the Journey reducer to the page: reads the chapter under the middle
 * of the screen, travels to requested chapters, hands control back when the
 * visitor scrolls, and puts the visitor back on their chapter (by its id)
 * after a reload, a Lite view switch, a language change or a resize.
 */
export function useJourneyState({ sectionRef, stops, lite, locale }) {
  const [state, dispatch] = useReducer(journeyReducer, initialJourneyState);
  const stateRef = useRef(state);
  const stopsRef = useRef(stops);
  const travelRef = useRef(NO_TRAVEL);
  const pausedRef = useRef(false);
  const lastInputRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    stopsRef.current = stops;
  }, [stops]);

  const chapters = useCallback(
    () => Array.from(sectionRef.current?.querySelectorAll(".journey-chapter") || []),
    [sectionRef]
  );

  // The chapter a reader is on: the last one whose top has reached the middle.
  const readChapter = useCallback(() => {
    const middle = window.innerHeight / 2;
    let index = 0;
    chapters().forEach((item, i) => {
      if (item.getBoundingClientRect().top <= middle) index = i;
    });
    return index;
  }, [chapters]);

  const chapterScrollTop = useCallback(
    (index) => {
      const item = chapters()[index];
      if (!item) return null;
      const rect = item.getBoundingClientRect();
      const top = window.scrollY + rect.top + Math.min(rect.height, window.innerHeight) / 2 - window.innerHeight / 2;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return Math.round(Math.max(0, Math.min(max, top)));
    },
    [chapters]
  );

  const endTravel = useCallback(() => {
    stopTimers(travelRef.current);
    travelRef.current = NO_TRAVEL;
    dispatch({ type: "arrived" });
  }, []);

  // While a trip is under way, check it is still moving. Some browsers don't
  // report the end of a smooth scroll the page cancelled, so this watch is
  // what notices a stalled trip.
  const resumeRef = useRef(() => {});
  const startTrip = useCallback(
    (trip) => {
      stopTimers(travelRef.current);
      const watch = setInterval(() => {
        const travel = travelRef.current;
        if (travel.watch !== watch) return clearInterval(watch);
        const y = window.scrollY;
        if (Math.abs(y - travel.top) < 2) return endTravel();
        if (travel.lastY !== null && Math.abs(y - travel.lastY) < 1) {
          // Stalled short of the destination: carry on, unless it was the visitor.
          if (Date.now() - lastInputRef.current > RECENT_INPUT_MS) resumeRef.current();
          else endTravel();
          return;
        }
        travel.lastY = y;
      }, WATCH_MS);
      travelRef.current = { ...trip, lastY: null, watch, timer: setTimeout(endTravel, MAX_TRAVEL_MS) };
    },
    [endTravel]
  );

  // `index` is the chapter travelled to, or "home" for the top of the page.
  const travelTo = useCallback(
    (top, instant, index) => {
      if (top === null || Math.abs(window.scrollY - top) < 2) {
        stopTimers(travelRef.current);
        travelRef.current = NO_TRAVEL;
        dispatch({ type: "arrived" });
        return;
      }
      startTrip({ top, index, resumes: 0 });
      window.scrollTo({ top, behavior: instant || reducedMotion() ? "instant" : "smooth" });
    },
    [startTrip]
  );

  // Where the current trip should end now (the layout may have changed).
  const travelTop = useCallback(
    (index) => (index === "home" ? 0 : chapterScrollTop(index)),
    [chapterScrollTop]
  );

  // The page stopped or moved a trip that the visitor didn't stop: carry on.
  const resumeTravel = useCallback(() => {
    const travel = travelRef.current;
    if (travel.top === null) return;
    const top = travelTop(travel.index);
    if (top === null || travel.resumes >= MAX_RESUMES) {
      endTravel();
      return;
    }
    startTrip({ top, index: travel.index, resumes: travel.resumes + 1 });
    window.scrollTo({ top, behavior: reducedMotion() ? "instant" : "smooth" });
  }, [travelTop, endTravel, startTrip]);

  useEffect(() => {
    resumeRef.current = resumeTravel;
  }, [resumeTravel]);

  /** Go to a chapter; `openCard` true/false opens/closes its card, undefined keeps it. */
  const request = useCallback(
    (index, { openCard, instant } = {}) => {
      const count = stopsRef.current.length;
      if (count === 0) return 0;
      const clamped = Math.max(0, Math.min(count - 1, index));
      dispatch({ type: "request", index: clamped, openCard });
      travelTo(chapterScrollTop(clamped), instant, clamped);
      return clamped;
    },
    [chapterScrollTop, travelTo]
  );

  const close = useCallback(() => dispatch({ type: "close" }), []);

  // Put the visitor back on their chapter after the layout changed under them.
  const recentre = useCallback(() => {
    const { active, inJourney, target } = stateRef.current;
    if (!inJourney || target !== null) return;
    pausedRef.current = true;
    const top = active === 0 && window.scrollY < (chapterScrollTop(0) ?? 0) ? 0 : chapterScrollTop(active);
    if (top !== null && Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
    requestAnimationFrame(() => requestAnimationFrame(() => (pausedRef.current = false)));
  }, [chapterScrollTop]);

  // Reading the chapter on scroll, and noticing the end of a travel.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      if (pausedRef.current) return;
      const travel = travelRef.current;
      if (travel.top !== null && Math.abs(window.scrollY - travel.top) < 2) endTravel();
      dispatch({ type: "scrolled", index: readChapter() });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    const onScrollEnd = () => {
      const travel = travelRef.current;
      if (travel.top === null) return;
      if (Math.abs(window.scrollY - travel.top) < 2) endTravel();
      // Stopped short and the visitor didn't do it: something on the page
      // interrupted the smooth scroll, so the trip carries on.
      else if (Date.now() - lastInputRef.current > RECENT_INPUT_MS) resumeTravel();
      else endTravel();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
    };
  }, [readChapter, endTravel, resumeTravel]);

  // The visitor's own scrolling always wins over a travel in progress.
  useEffect(() => {
    const takeOver = () => {
      lastInputRef.current = Date.now();
      if (travelRef.current.top === null) return;
      // Stop the smooth scroll where it is; the visitor's own scroll follows.
      window.scrollTo({ top: window.scrollY, behavior: "instant" });
      stopTimers(travelRef.current);
      travelRef.current = NO_TRAVEL;
      dispatch({ type: "userScroll" });
      // The page may not move again (the trip had barely started): read the
      // chapter that is on screen now rather than wait for a scroll event.
      dispatch({ type: "scrolled", index: readChapter() });
    };
    const onKey = (event) => {
      if (event.defaultPrevented || !SCROLL_KEYS.has(event.key)) return;
      if (event.target.closest?.("input, select, textarea, [contenteditable]")) return;
      takeOver();
    };
    const onWheel = (event) => {
      // Scrolling inside the card or another scroll box isn't page scrolling.
      if (event.target.closest?.(".journey-card")) return;
      takeOver();
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", takeOver, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", takeOver);
      window.removeEventListener("keydown", onKey);
    };
  }, [readChapter]);

  // On screen while the Journey crosses the middle of the viewport.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => dispatch({ type: entry.isIntersecting ? "entered" : "left" }),
      { rootMargin: "-49% 0px -50% 0px" }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [sectionRef]);

  // Home (brand or nav link): the hero, no card, nothing travelling elsewhere.
  useEffect(() => {
    const goHome = () => {
      startTrip({ top: 0, index: "home", resumes: 0 });
      dispatch({ type: "home" });
    };
    window.addEventListener("journey-home", goHome);
    return () => window.removeEventListener("journey-home", goHome);
  }, [startTrip]);

  // Remember where the visitor is, by chapter id or section, for a reload.
  useEffect(() => {
    if (state.target !== null) return;
    const save = () => {
      const { active, inJourney } = stateRef.current;
      let place = { stop: stopsRef.current[active]?.id ?? null };
      if (!inJourney) {
        const middle = window.innerHeight / 2;
        const section = LOWER_SECTIONS.map((id) => document.getElementById(id)).find((element) => {
          const rect = element?.getBoundingClientRect();
          return rect && rect.top <= middle && rect.bottom >= middle;
        });
        place = section ? { section: section.id } : place;
      }
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(place));
      } catch {
        /* private mode: nothing to remember */
      }
    };
    save();
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [state.active, state.inJourney, state.target]);

  // After a reload, go back to the same chapter (or section) once.
  useLayoutEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    let place = null;
    try {
      place = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    } catch {
      place = null;
    }
    if (!place) return;
    if (place.section) {
      const element = document.getElementById(place.section);
      if (element) window.scrollTo({ top: Math.max(0, layoutTop(element) - headerHeight()), behavior: "instant" });
      return;
    }
    const index = stopsRef.current.findIndex((stop) => stop.id === place.stop);
    if (index > 0) request(index, { instant: true, openCard: false });
    // Only on mount: later changes are handled by the relayout effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lite view, language or content changed: stay on the same chapter.
  // (Not on the first render: the reload restore above has just run.)
  const firstLayoutRef = useRef(true);
  useLayoutEffect(() => {
    if (firstLayoutRef.current) {
      firstLayoutRef.current = false;
      return;
    }
    recentre();
  }, [lite, locale, stops, recentre]);

  // The window changed size (rotation, resizing): stay on the same chapter.
  useEffect(() => {
    let width = window.innerWidth;
    let timer = null;
    const onResize = () => {
      // Phones resize the height while the address bar slides; that's not a relayout.
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      pausedRef.current = true;
      clearTimeout(timer);
      timer = setTimeout(() => requestAnimationFrame(recentre), 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [recentre]);

  // Content above the visitor grew or shrank (fonts, images, CMS data).
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof ResizeObserver === "undefined") return;
    let height = section.offsetHeight;
    const observer = new ResizeObserver(() => {
      if (section.offsetHeight === height) return;
      height = section.offsetHeight;
      if (Date.now() - lastInputRef.current < RECENT_INPUT_MS) return;
      // Mid-trip: aim at where the destination is now.
      if (travelRef.current.top !== null) resumeTravel();
      else if (stateRef.current.active > 0) recentre();
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [sectionRef, recentre, resumeTravel]);

  // Marks the Journey as live once React runs it (the first HTML is static),
  // so tests and tools can wait for a page that responds.
  useEffect(() => {
    const section = sectionRef.current;
    if (section) section.dataset.ready = "true";
  }, [sectionRef]);

  useEffect(() => () => stopTimers(travelRef.current), []);

  return { state, request, close };
}
