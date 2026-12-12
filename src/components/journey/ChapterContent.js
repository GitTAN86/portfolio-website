import { pickText } from "@/lib/journey/normalize";
import MetricChips from "./MetricChips";
import CompanyBadges from "./CompanyBadges";
import PassportStamps from "./PassportStamps";
import BoardingPasses from "./BoardingPasses";
import Postcard from "./Postcard";

// The words of one chapter. `detail` decides how much: "teaser" for the
// scroll panels, "full" for the card and the Lite timeline. `extras` holds
// what some chapters show besides their own text: skills as passport
// stamps on the AI chapter, CV boarding passes and the postcard at the end.
export default function ChapterContent({ stop, locale, detail = "full", headingId, extras }) {
  const text = (value) => pickText(value, locale);
  const full = detail === "full";
  const meta = [text(stop.dates), text(stop.place)].filter(Boolean).join(" · ");
  const highlights = stop.highlights.map(text).filter(Boolean);
  const shownHighlights = full ? highlights : highlights.slice(0, 3);
  const labels = extras?.labels;
  const shortPlace = (value) => text(value).split(" · ")[0];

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
      {full && <MetricChips metrics={stop.metrics} locale={locale} />}
      {full && <CompanyBadges badges={stop.badges} />}
      {full && stop.kind === "ai" && extras && (
        <PassportStamps stamps={extras.journey.stamps} locale={locale} label={labels.stamps} />
      )}
      {stop.kind === "next" && extras && (
        <div className="journey-finale">
          <BoardingPasses
            passes={extras.journey.passes}
            cvUrl={extras.cvUrl}
            locale={locale}
            labels={labels}
            name={extras.name}
            from={extras.from ? shortPlace(extras.from.place) : ""}
            to={shortPlace(stop.place)}
          />
          <Postcard labels={labels} />
        </div>
      )}
    </>
  );
}
