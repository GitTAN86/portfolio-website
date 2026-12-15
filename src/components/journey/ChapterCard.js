import { useEffect, useRef } from "react";
import ChapterContent from "./ChapterContent";

const CLOSE_DRAG = 80;

// All the details of the active chapter, opened from the rail (or a globe
// pin). Takes focus when it opens; Escape or the close button hands focus
// back to whatever opened it (handled by Journey).
export default function ChapterCard({ stop, locale, closeLabel, onClose, onTabOut, extras }) {
  const cardRef = useRef(null);

  // A new chapter starts at the top of the card (the element is reused).
  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0;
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

  // Phone sheet: dragging the handle down more than 80px closes the card;
  // a shorter drag springs back.
  const onHandleDown = (event) => {
    const card = cardRef.current;
    if (!card) return;
    const handle = event.currentTarget;
    const startY = event.clientY;
    let moved = 0;
    handle.setPointerCapture?.(event.pointerId);
    card.style.transition = "none";
    const move = (moveEvent) => {
      moved = Math.max(0, moveEvent.clientY - startY);
      card.style.transform = `translateY(${moved}px)`;
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      card.style.transition = "";
      card.style.transform = "";
      if (moved > CLOSE_DRAG) onClose();
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  };

  // Tab past the last control (or Shift+Tab before the first) leaves the
  // card for the rail instead of jumping through the page.
  const onKeyDown = (event) => {
    if (event.key !== "Tab" || !onTabOut) return;
    const focusable = Array.from(cardRef.current?.querySelectorAll("a[href], button:not([disabled]), [tabindex='0']") || []);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;
    if (!event.shiftKey && (current === last || current === cardRef.current)) {
      if (current === cardRef.current) return; // into the card first
      event.preventDefault();
      onTabOut(true);
    } else if (event.shiftKey && (current === first || current === cardRef.current)) {
      event.preventDefault();
      onTabOut(false);
    }
  };

  return (
    <div
      ref={cardRef}
      onKeyDown={onKeyDown}
      className="journey-card glass-card"
      role="region"
      aria-labelledby="journey-card-title"
      tabIndex={-1}
      data-kind={stop.kind}
    >
      <div className="journey-card__handle" aria-hidden="true" onPointerDown={onHandleDown} />
      <button type="button" className="journey-card__close" onClick={onClose}>
        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
        <span className="visually-hidden">{closeLabel}</span>
      </button>
      <ChapterContent stop={stop} locale={locale} detail="full" headingId="journey-card-title" extras={extras} />
    </div>
  );
}
