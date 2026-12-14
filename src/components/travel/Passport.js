"use client";

import { useEffect, useRef } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { passportFor } from "@/lib/travel/toTravelWorld";
import { scrollToSection } from "@/lib/scrollToSection";

// One field label: the page language, then the second language in small type.
function FieldLabel({ name, labels, second, secondLocale }) {
  return (
    <small className="passport__label">
      {labels[name]}
      {second[name] !== labels[name] && (
        <>
          <span className="passport__label-divider" aria-hidden="true">/</span>
          <span className="passport__label-second" lang={secondLocale} dir={secondLocale === "fa" ? "rtl" : "ltr"} aria-hidden="true">
            {second[name]}
          </span>
        </>
      )}
    </small>
  );
}

// The holographic sheen follows the pointer over the card; on touch screens
// it drifts as the page scrolls. With reduced motion it stays still.
function usePointerSheen() {
  const ref = useRef(null);
  useEffect(() => {
    const card = ref.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let next = null;
    const apply = () => {
      frame = 0;
      if (!next) return;
      card.style.setProperty("--sheen-x", `${next.x.toFixed(1)}%`);
      card.style.setProperty("--sheen-y", `${next.y.toFixed(1)}%`);
    };
    const set = (x, y) => {
      next = { x, y };
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onPointer = (event) => {
      const box = card.getBoundingClientRect();
      set(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100);
    };
    const onScroll = () => set(62 - Math.min(window.scrollY / 8, 50), 38 + Math.min(window.scrollY / 12, 40));
    const hover = window.matchMedia("(hover: hover)").matches;
    if (hover) card.addEventListener("pointermove", onPointer);
    else window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return ref;
}

// The start screen: a passport data page beside the globe. Field labels are
// bilingual like a real passport: the page language plus Persian (English
// on the Persian page). The name is the page's h1; the split name fields
// and the code line are the same facts drawn as a document.
export default function Passport({ data, locale }) {
  const passport = passportFor(data, locale);
  const labels = journeyLabels(locale);
  const secondLocale = locale === "fa" ? "en" : "fa";
  const second = journeyLabels(secondLocale);
  const secondDir = secondLocale === "fa" ? "rtl" : "ltr";

  const cardRef = usePointerSheen();
  const label = (name) => <FieldLabel name={name} labels={labels} second={second} secondLocale={secondLocale} />;

  return (
    <article ref={cardRef} className="passport" aria-labelledby="journey-title">
      <div className="passport__top">
        <span className="passport__titles">
          <span>
            <i className="fa-solid fa-earth-asia" aria-hidden="true"></i>
            {labels.passportTitle}
          </span>
          {second.passportTitle !== labels.passportTitle && (
            <span lang={secondLocale} dir={secondDir} aria-hidden="true">
              {second.passportTitle}
            </span>
          )}
        </span>
        <span className="passport__chip" aria-hidden="true"></span>
      </div>

      <h1 id="journey-title" className="visually-hidden">
        {passport.fullName}
      </h1>

      <div className="passport__body">
        {passport.photo && (
          <img
            src={passport.photo}
            alt=""
            className="passport__photo"
            width="150"
            height="190"
            fetchPriority="high"
            decoding="async"
          />
        )}
        <div className="passport__fields">
          <div className="passport__names" aria-hidden="true">
            {passport.surname && (
              <div className="passport__field">
                {label("surname")}
                <span className="passport__name">{passport.surname}</span>
              </div>
            )}
            <div className="passport__field">
              {label("givenName")}
              <span className="passport__name">{passport.givenName}</span>
            </div>
          </div>
          <dl className="passport__facts">
            {passport.occupation && (
              <div className="passport__field">
                <dt>{label("occupation")}</dt>
                <dd>{passport.occupation}</dd>
              </div>
            )}
            {passport.basedIn && (
              <div className="passport__field">
                <dt>{label("basedIn")}</dt>
                <dd>{passport.basedIn}</dd>
              </div>
            )}
            {passport.nextDestination && (
              <div className="passport__field passport__field--next">
                <dt>{label("nextDestination")}</dt>
                <dd>{passport.nextDestination}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {passport.photo && <img src={passport.photo} alt="" className="passport__ghost" aria-hidden="true" loading="lazy" decoding="async" />}

      <div className="passport__actions">
        {passport.cvUrl && (
          <a href={passport.cvUrl} target="_blank" rel="noopener noreferrer" className="passport__btn passport__btn--primary">
            <i className="fa-solid fa-download" aria-hidden="true"></i>
            {labels.cv}
          </a>
        )}
        <a href="#contact" className="passport__btn" onClick={(event) => scrollToSection(event, "contact")}>
          <i className="fa-regular fa-envelope" aria-hidden="true"></i>
          {labels.contact}
        </a>
      </div>

      <p className="passport__code" aria-hidden="true" dir="ltr">
        <span>{passport.code[0]}</span>
        <span>{passport.code[1]}</span>
      </p>
    </article>
  );
}
