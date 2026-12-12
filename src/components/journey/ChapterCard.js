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
