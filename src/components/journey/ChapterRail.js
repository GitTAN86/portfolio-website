import { pickText } from "@/lib/journey/normalize";

// Numbered stops beside the globe. Buttons, so keyboard and screen reader
// users can jump to any chapter; the visible number is part of the name.
export default function ChapterRail({ stops, locale, activeIndex, numberOffset, label, onSelect }) {
  return (
    <nav className="journey-rail" aria-label={label}>
      <ol>
        {stops.map((stop, index) => {
          const number = index + numberOffset;
          const isIntro = stop.kind === "intro";
          return (
            <li key={stop.id}>
              <button
                type="button"
                className="journey-rail__button"
                aria-current={index === activeIndex ? "step" : undefined}
                onClick={(event) => onSelect(index, event.currentTarget)}
              >
                <span className="journey-rail__dot" aria-hidden="true">
                  {isIntro ? <i className="fa-solid fa-earth-asia"></i> : number}
                </span>
                <span className="journey-rail__label">
                  {isIntro ? "" : <span className="visually-hidden">{number}. </span>}
                  {pickText(stop.title, locale)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
