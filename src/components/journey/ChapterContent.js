import { pickText } from "@/lib/journey/normalize";

// The words of one chapter. `detail` decides how much: "teaser" for the
// scroll panels, "full" for the card and the Lite timeline.
export default function ChapterContent({ stop, locale, detail = "full", headingId }) {
  const text = (value) => pickText(value, locale);
  const meta = [text(stop.dates), text(stop.place)].filter(Boolean).join(" · ");
  const highlights = stop.highlights.map(text).filter(Boolean);
  const shownHighlights = detail === "teaser" ? highlights.slice(0, 3) : highlights;
  const metrics = stop.metrics.filter((metric) => metric.value);

  return (
    <>
      {meta && <p className="journey-chapter__meta">{meta}</p>}
      <h2 id={headingId} className="journey-chapter__title">{text(stop.title)}</h2>
      {text(stop.organisation) && <p className="journey-chapter__org">{text(stop.organisation)}</p>}
      {text(stop.summary) && <p className="journey-chapter__summary">{text(stop.summary)}</p>}
      {shownHighlights.length > 0 && (
        <ul className="journey-chapter__highlights">
          {shownHighlights.map((highlight, index) => (
            <li key={index}>{highlight}</li>
          ))}
        </ul>
      )}
      {detail === "full" && metrics.length > 0 && (
        <ul className="journey-metrics">
          {metrics.map((metric, index) => (
            <li key={index} className="journey-metric">
              <span className="journey-metric__value">{metric.value}</span>
              <span className="journey-metric__label">{text(metric.label)}</span>
            </li>
          ))}
        </ul>
      )}
      {detail === "full" && stop.badges.length > 0 && (
        <ol className="journey-badges">
          {stop.badges.map((badge, index) => (
            <li key={index} className="journey-badge">
              <span className="journey-badge__year">{badge.year}</span>
              <span className="journey-badge__name">{badge.name}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
