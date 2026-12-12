"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { pickText, visibleStops } from "@/lib/journey/normalize";
import { journeyLabels } from "@/lib/journey/labels";
import { scrollToSection } from "@/lib/scrollToSection";
import ChapterContent from "./ChapterContent";
import ChapterRail from "./ChapterRail";
import ChapterCard from "./ChapterCard";
import JourneyLite from "./JourneyLite";
import GlobeCanvas from "./GlobeCanvas";
import { reportContextLost } from "@/lib/journey/useLiteMode";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// While a rail click or key press scrolls the page, the chapters passing the
// middle of the screen must not steal the active chapter.
const SCROLL_LOCK_MS = 2000;

/**
 * The career story. Every chapter is real text in the page (screen readers,
 * search engines, Lite mode); the globe behind it (Task 3) only follows the
 * active chapter. Scroll, the rail, a globe pin or the keyboard move it.
 */
export default function Journey({ data, locale, lite, onActiveChange }) {
  const journey = data.journey;
  const stops = useMemo(() => (journey?.enabled ? visibleStops(journey) : []), [journey]);
  const labels = journeyLabels(locale);
  const text = (value) => pickText(value, locale);

  const [activeIndex, setActiveIndex] = useState(0);
  const [cardOpen, setCardOpen] = useState(false);
  const [globeReady, setGlobeReady] = useState(false);
  const [globeStop, setGlobeStop] = useState(null);
  const [globeRunning, setGlobeRunning] = useState(false);
  const [inJourney, setInJourney] = useState(true);
  const activeRef = useRef(0);
  const cardTriggerRef = useRef(null);
  const sectionRef = useRef(null);
  const introRef = useRef(null);
  const scrollLockRef = useRef(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, stops.length - 1));
  const activeStop = stops[safeIndex];
  const numberOffset = stops[0]?.kind === "intro" ? 0 : 1;
  const showStory = stops.length > 0;

  const setActive = useCallback((index) => {
    activeRef.current = index;
    setActiveIndex(index);
  }, []);

  useEffect(() => {
    onActiveChange?.(safeIndex, activeStop);
  }, [safeIndex, activeStop, onActiveChange]);

  const chapterElements = () => Array.from(sectionRef.current?.querySelectorAll(".journey-chapter") || []);
  const railButtons = () => Array.from(sectionRef.current?.querySelectorAll(".journey-rail__button") || []);

  const scrollToChapter = (index) => {
    const item = chapterElements()[index];
    if (!item) return;
    const rect = item.getBoundingClientRect();
    const top = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
    clearTimeout(scrollLockRef.current);
    const release = () => {
      clearTimeout(scrollLockRef.current);
      scrollLockRef.current = null;
      window.removeEventListener("scrollend", release);
    };
    scrollLockRef.current = setTimeout(release, SCROLL_LOCK_MS);
    window.addEventListener("scrollend", release);
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const goTo = (index) => {
    const clamped = Math.max(0, Math.min(stops.length - 1, index));
    setActive(clamped);
    scrollToChapter(clamped);
    return clamped;
  };

  const openCard = (index, trigger) => {
    goTo(index);
    cardTriggerRef.current = trigger || null;
    setCardOpen(true);
  };

  const closeCard = () => {
    setCardOpen(false);
    const trigger = cardTriggerRef.current;
    const fallback = railButtons()[activeRef.current];
    (trigger?.isConnected ? trigger : fallback)?.focus({ preventScroll: true });
  };

  const onKeyDown = (event) => {
    if (lite || !showStory) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest("input, select, textarea")) return;

    if (event.key === "Escape") {
      if (cardOpen) {
        event.preventDefault();
        closeCard();
      }
      return;
    }

    const rtl = document.documentElement.dir === "rtl";
    const current = activeRef.current;
    const steps = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    };
    let next = null;
    if (event.key in steps) next = current + steps[event.key];
    else if (/^[0-9]$/.test(event.key)) next = Number(event.key) - numberOffset;
    if (next === null || next < 0 || next >= stops.length) return;

    event.preventDefault();
    goTo(next);
    // Roving focus: arrows on the rail carry focus to the new stop.
    if (event.target.closest(".journey-rail")) railButtons()[next]?.focus({ preventScroll: true });
  };

  // Scrolling through the chapters moves the story along.
  useEffect(() => {
    if (lite || !showStory) return;
    const items = Array.from(sectionRef.current?.querySelectorAll(".journey-chapter") || []);
    const reduce = prefersReducedMotion();
    const triggers = items.map((item, index) =>
      ScrollTrigger.create({
        trigger: item,
        start: "top center",
        end: "bottom center",
        onToggle: (self) => {
          if (self.isActive && !scrollLockRef.current) setActive(index);
        },
      })
    );
    const panels = items.map((item) => item.querySelector(".journey-chapter__panel")).filter(Boolean);
    const reveals = reduce
      ? []
      : panels.map((panel) =>
          gsap.fromTo(
            panel,
            { opacity: 0, y: 48 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power2.out",
              scrollTrigger: { trigger: panel, start: "top 85%", toggleActions: "play none none reverse" },
            }
          )
        );
    ScrollTrigger.refresh();
    return () => {
      triggers.forEach((trigger) => trigger.kill());
      reveals.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
      gsap.set(panels, { clearProps: "opacity,transform" });
    };
  }, [lite, showStory, stops, setActive]);

  // The name and actions rise in once on load.
  useEffect(() => {
    const intro = introRef.current;
    if (!intro || prefersReducedMotion()) return;
    const tween = gsap.from(intro.children, {
      opacity: 0,
      y: 24,
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "opacity,transform",
    });
    return () => {
      tween.progress(1).kill();
    };
  }, []);

  useEffect(() => () => clearTimeout(scrollLockRef.current), []);

  // The Journey is "on screen" while it crosses the middle of the viewport.
  // Leaving it closes the card and takes the rail and card out of reach.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInJourney(entry.isIntersecting);
        if (entry.isIntersecting) return;
        const card = section.querySelector(".journey-card");
        if (card?.contains(document.activeElement)) document.activeElement.blur();
        setCardOpen(false);
      },
      { rootMargin: "-49% 0px -50% 0px" }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Going home (brand or nav link to #journey) shows the hero, not a card.
  useEffect(() => {
    const goHome = (event) => {
      if (!event.target.closest?.('a[href="#journey"]')) return;
      setCardOpen(false);
      setActive(0);
    };
    document.addEventListener("click", goHome);
    return () => document.removeEventListener("click", goHome);
  }, [setActive]);

  const name = text(journey?.intro?.title) || text(data.heroName);
  const extrasFor = (index) => ({ journey, cvUrl: data.cvUrl, name, labels, from: stops[index - 1] });
  const subtitle = text(journey?.intro?.subtitle) || text(data.heroTagline);
  const headline = text(data.heroHeadline);

  return (
    <section
      id="journey"
      ref={sectionRef}
      className={`journey scroll-section ${lite ? "journey--lite" : "journey--globe"}${showStory ? "" : " journey--intro-only"}`}
      aria-labelledby="journey-title"
      data-active-stop={activeStop?.id}
      data-active-index={safeIndex}
      data-card-open={cardOpen ? "true" : undefined}
      data-in-journey={inJourney ? "true" : undefined}
      data-globe={!lite && globeReady ? "ready" : undefined}
      data-globe-state={!lite && globeReady ? (globeRunning ? "running" : "paused") : undefined}
      data-globe-stop={!lite && globeReady ? globeStop ?? undefined : undefined}
      onKeyDown={onKeyDown}
    >
      {!lite && showStory && (
        <>
          <div className="journey-layer journey-layer--stage">
          <div className="journey-stage">
            <div className="journey-globe-slot" aria-hidden="true">
              <GlobeCanvas
                stops={stops}
                activeIndex={safeIndex}
                cardOpen={cardOpen}
                onPinClick={(index) => openCard(index, null)}
                onFail={reportContextLost}
                onReady={() => setGlobeReady(true)}
                onShow={setGlobeStop}
                onRunningChange={setGlobeRunning}
              />
            </div>
          </div>
          </div>
          <div className="journey-layer journey-layer--hud">
          <div className="journey-hud" inert={!inJourney}>
            <ChapterRail
              stops={stops}
              locale={locale}
              activeIndex={safeIndex}
              numberOffset={numberOffset}
              label={labels.chapters}
              onSelect={openCard}
            />
            {cardOpen && activeStop && (
              <ChapterCard
                stop={activeStop}
                locale={locale}
                closeLabel={labels.close}
                onClose={closeCard}
                extras={extrasFor(safeIndex)}
              />
            )}
          </div>
          </div>
        </>
      )}

      <div className="journey-body">
        <div ref={introRef} className="journey-intro">
          {data.profileImage && (
            <img src={data.profileImage} alt="" className="journey-intro__photo" width="128" height="128" fetchPriority="high" decoding="async" />
          )}
          <p className="greeting">{labels.greeting}</p>
          <h1 id="journey-title" className="name">{name}</h1>
          {subtitle && <p className="tagline">{subtitle}</p>}
          {headline && <p className="headline">{headline}</p>}
          <div className="hero-actions">
            {data.cvUrl && data.cvUrl !== "#" && (
              <a href={data.cvUrl} target="_blank" rel="noopener noreferrer" className="cta-btn cta-btn--primary">
                <i className="fa-solid fa-download" aria-hidden="true"></i>
                {labels.cv}
              </a>
            )}
            <a href="#contact" className="cta-btn" onClick={(event) => scrollToSection(event, "contact")}>
              <i className="fa-regular fa-envelope" aria-hidden="true"></i>
              {labels.contact}
            </a>
          </div>
          {showStory && stops.length > 1 && (
            <button type="button" className="journey-start" onClick={() => goTo(numberOffset === 0 ? 1 : 0)}>
              {text(journey.intro.cta) || labels.start}
              <i className="fa-solid fa-arrow-down" aria-hidden="true"></i>
            </button>
          )}
        </div>

        {showStory && lite && <JourneyLite stops={stops} locale={locale} extrasFor={extrasFor} />}

        {showStory && !lite && (
          <ol className="journey-chapters" aria-label={labels.story}>
            {stops.map((stop, index) => (
              <li
                key={stop.id}
                className={`journey-chapter${index === safeIndex ? " is-active" : ""}`}
                data-stop-id={stop.id}
                data-kind={stop.kind}
              >
                <article className="journey-chapter__panel glass-card">
                  <ChapterContent stop={stop} locale={locale} detail="teaser" extras={extrasFor(index)} />
                  <button
                    type="button"
                    className="journey-chapter__more"
                    onClick={(event) => openCard(index, event.currentTarget)}
                  >
                    {labels.more}
                    <span className="visually-hidden">: {text(stop.title)}</span>
                  </button>
                </article>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
