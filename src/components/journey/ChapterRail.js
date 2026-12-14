import { pickText } from "@/lib/journey/normalize";
import { journeyLabels } from "@/lib/journey/labels";

// Numbered stops beside the globe. Buttons, so keyboard and screen reader
// users can jump to any chapter. Each has a fixed name ("Chapter 3: …"),
// whatever label is showing at the moment.
export default function ChapterRail({ stops, locale, activeIndex, numberOffset, label, onSelect }) {
  const labels = journeyLabels(locale);
  return (
    <nav className="journey-rail" aria-label={label}>
      <ol>
        {stops.map((stop, index) => {
          const number = index + numberOffset;
          const isIntro = stop.kind === "intro";
          const title = pickText(stop.title, locale);
          return (
            <li key={stop.id}>
              <button
                type="button"
                className="journey-rail__button"
                aria-current={index === activeIndex ? "step" : undefined}
                aria-label={isIntro ? title || labels.start : `${labels.chapter} ${number}: ${title}`}
                onClick={(event) => onSelect(index, event.currentTarget)}
              >
                <span className="journey-rail__dot" aria-hidden="true">
                  {isIntro ? <i className="fa-solid fa-earth-asia"></i> : number}
                </span>
                <span className="journey-rail__label" aria-hidden="true">
                  {title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
