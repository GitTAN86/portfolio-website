import { pickText } from "@/lib/journey/normalize";
import MetricChips from "./MetricChips";
import CompanyBadges from "./CompanyBadges";
import PassportStamps from "./PassportStamps";
import BoardingPasses from "./BoardingPasses";
import Postcard from "./Postcard";

// Whether a chapter's card shows anything its short panel doesn't: bullet
// points, figures, company badges, or the skill stamps on the AI chapter.
export function hasMoreDetail(stop, extras, locale) {
  const text = (value) => pickText(value, locale);
  if (stop.highlights.some((highlight) => text(highlight))) return true;
  if ((stop.metrics || []).length > 0 || (stop.badges || []).length > 0) return true;
  return stop.kind === "ai" && Boolean(extras?.journey?.stamps?.some((stamp) => text(stamp.label)));
}

// The words of one chapter. `detail` decides how much: "teaser" for the
// scroll panels (the story), "full" for the card and the Lite timeline
// (the story plus every detail). `extras` holds
// what some chapters show besides their own text: skills as passport
// stamps on the AI chapter, CV boarding passes and the postcard at the end.
export default function ChapterContent({ stop, locale, detail = "full", headingId, extras }) {
  const text = (value) => pickText(value, locale);
  const full = detail === "full";
  const meta = [text(stop.dates), text(stop.place)].filter(Boolean).join(" · ");
  const highlights = stop.highlights.map(text).filter(Boolean);
  const shownHighlights = full ? highlights : [];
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
