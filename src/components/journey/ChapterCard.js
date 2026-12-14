import { useEffect, useRef } from "react";
import ChapterContent from "./ChapterContent";

// All the details of the active chapter, opened from the rail (or a globe
// pin). Takes focus when it opens; Escape or the close button hands focus
// back to whatever opened it (handled by Journey).
export default function ChapterCard({ stop, locale, closeLabel, onClose, extras }) {
  const cardRef = useRef(null);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, [stop.id]);

  // When the card scrolls, a fade at its bottom says there is more below.
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const update = () => {
      const more = card.scrollHeight - card.clientHeight - card.scrollTop > 4;
      if (more) card.dataset.moreBelow = "true";
      else delete card.dataset.moreBelow;
    };
    update();
    card.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(card);
    Array.from(card.children).forEach((child) => observer?.observe(child));
    return () => {
      card.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [stop.id]);

  return (
    <div
      ref={cardRef}
      className="journey-card glass-card"
      role="region"
      aria-labelledby="journey-card-title"
      tabIndex={-1}
      data-kind={stop.kind}
    >
      <button type="button" className="journey-card__close" onClick={onClose}>
        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
        <span className="visually-hidden">{closeLabel}</span>
      </button>
      <ChapterContent stop={stop} locale={locale} detail="full" headingId="journey-card-title" extras={extras} />
    </div>
  );
}
