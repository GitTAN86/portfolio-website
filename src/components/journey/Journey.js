"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { pickText, visibleStops } from "@/lib/journey/normalize";
import { journeyLabels } from "@/lib/journey/labels";
import ChapterContent, { hasMoreDetail } from "./ChapterContent";
import ChapterRail from "./ChapterRail";
import ChapterCard from "./ChapterCard";
import JourneyLite from "./JourneyLite";
import GlobeCanvas from "./GlobeCanvas";
import { reportContextLost } from "@/lib/journey/useLiteMode";
import { useJourneyState } from "@/lib/journey/useJourneyState";
import Passport from "@/components/travel/Passport";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  const [globeReady, setGlobeReady] = useState(false);
  const [globeStop, setGlobeStop] = useState(null);
  const [globeRunning, setGlobeRunning] = useState(false);
  const cardTriggerRef = useRef(null);
  const sectionRef = useRef(null);
  const introRef = useRef(null);
  const { state, request, close } = useJourneyState({ sectionRef, stops, lite, locale });
  const { active: activeIndex, cardOpen, inJourney } = state;

  const safeIndex = Math.min(activeIndex, Math.max(0, stops.length - 1));
  const activeStop = stops[safeIndex];
  const numberOffset = stops[0]?.kind === "intro" ? 0 : 1;
  const showStory = stops.length > 0;

  useEffect(() => {
    onActiveChange?.(safeIndex, activeStop);
  }, [safeIndex, activeStop, onActiveChange]);

  const railButtons = () => Array.from(sectionRef.current?.querySelectorAll(".journey-rail__button") || []);

  const goTo = (index) => request(index);

  // A card only opens when it has more to show than the chapter's panel;
  // otherwise the rail or a pin just travels there.
  const openCard = (index, trigger) => {
    const stop = stops[index];
    const more = Boolean(stop) && hasMoreDetail(stop, extrasFor(index), locale);
    cardTriggerRef.current = more ? trigger || null : null;
    request(index, { openCard: more });
  };

  // Focus goes back to what opened the card (a More button, a rail stop or
  // a pin) once the chapter panel is visible again; if that is off screen,
  // to the current stop on the rail.
  const closeCard = (target) => {
    close();
    const index = activeIndex;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const trigger = target || cardTriggerRef.current;
        const fallback = railButtons()[index];
        const onScreen = (element) => {
          if (!element?.isConnected) return false;
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight && getComputedStyle(element).visibility !== "hidden";
        };
        (onScreen(trigger) ? trigger : fallback)?.focus({ preventScroll: true });
      })
    );
  };

  const onKeyDown = (event) => {
    if (lite || !showStory) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : document.body;
    if (target.closest("input, select, textarea, [contenteditable], dialog")) return;
    if (document.querySelector("dialog[open]")) return;
    // Inside the Journey, or anywhere on the page while it is on screen and
    // focus is not on another part of the page.
    const inside = sectionRef.current?.contains(target);
    if (!inside && !(inJourney && (target === document.body || target === document.documentElement))) return;

    if (event.key === "Escape") {
      if (cardOpen) {
        event.preventDefault();
        closeCard();
      }
      return;
    }

    const rtl = document.documentElement.dir === "rtl";
    const current = activeIndex;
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

  // Chapter panels rise in as they reach the screen. (Which chapter is
  // current is decided by useJourneyState, not by these triggers.)
  useEffect(() => {
    if (lite || !showStory) return;
    const items = Array.from(sectionRef.current?.querySelectorAll(".journey-chapter") || []);
    const reduce = prefersReducedMotion();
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
      reveals.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
      gsap.set(panels, { clearProps: "opacity,transform" });
    };
  }, [lite, showStory, stops]);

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

  // Keys work whenever the Journey is on screen, not only once focus is in it.
  const keyHandler = useRef(onKeyDown);
  useEffect(() => {
    keyHandler.current = onKeyDown;
  });
  useEffect(() => {
    const listener = (event) => keyHandler.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Tab past the card's last control closes it and moves on to the chapter's
  // panel; Shift+Tab before its first goes back to the current rail stop.
  // Both are on screen, so the page never jumps.
  const onCardTabOut = (forward) => {
    if (!forward) {
      railButtons()[activeIndex]?.focus({ preventScroll: true });
      return;
    }
    // Forward: the card closes and focus moves on to the chapter's own
    // panel (its More button), so Tab carries on through the page.
    const panelMore = sectionRef.current?.querySelector(`.journey-chapter[data-stop-id="${activeStop?.id}"] .journey-chapter__more`);
    closeCard(panelMore);
  };

  const name = text(journey?.intro?.title) || text(data.heroName);
  const extrasFor = (index) => ({ journey, cvUrl: data.cvUrl, name, labels, from: stops[index - 1] });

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
      data-travelling={state.target !== null ? "true" : undefined}
      data-globe={!lite && globeReady ? "ready" : undefined}
      data-globe-state={!lite && globeReady ? (globeRunning ? "running" : "paused") : undefined}
      data-globe-stop={!lite && globeReady ? globeStop ?? undefined : undefined}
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
                onTabOut={onCardTabOut}
                stop={activeStop}
                locale={locale}
                closeLabel={labels.close}
                onClose={() => closeCard()}
                extras={extrasFor(safeIndex)}
              />
            )}
          </div>
          </div>
        </>
      )}

      <div className="journey-body">
        <div ref={introRef} className="journey-intro">
          <Passport data={data} locale={locale} />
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
                  {hasMoreDetail(stop, extrasFor(index), locale) && (
                    <button
                      type="button"
                      className="journey-chapter__more"
                      onClick={(event) => openCard(index, event.currentTarget)}
                    >
                      {labels.more}
                      <span className="visually-hidden">: {text(stop.title)}</span>
                    </button>
                  )}
                </article>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
