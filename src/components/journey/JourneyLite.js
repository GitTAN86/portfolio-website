import ChapterContent from "./ChapterContent";

// The journey without WebGL: one vertical timeline with every detail.
export default function JourneyLite({ stops, locale, extrasFor }) {
  return (
    <div className="journey-lite">
      <ol className="journey-chapters journey-chapters--timeline">
        {stops.map((stop, index) => (
          <li key={stop.id} className="journey-chapter" data-stop-id={stop.id} data-kind={stop.kind}>
            <span className="journey-chapter__marker" aria-hidden="true"></span>
            <article className="journey-chapter__panel glass-card">
              <ChapterContent stop={stop} locale={locale} detail="full" extras={extrasFor(index)} />
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
