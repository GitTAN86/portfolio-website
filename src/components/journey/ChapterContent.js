import { pickText, pickTextWithLang } from "@/lib/journey/normalize";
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
  // Text with its language: English standing in for a missing translation
  // is marked as English, so it reads left to right on a Persian page.
  const withLang = (value) => {
    const { text: words, lang } = pickTextWithLang(value, locale);
    return { words, props: lang !== locale ? { lang, dir: lang === "fa" ? "rtl" : "ltr" } : {} };
  };
  const title = withLang(stop.title);
  const organisation = withLang(stop.organisation);
  const summary = withLang(stop.summary);
  const highlights = stop.highlights.map(withLang).filter((item) => item.words);
  const shownHighlights = full ? highlights : [];
  const labels = extras?.labels;
  const shortPlace = (value) => text(value).split(" · ")[0];

  return (
    <>
      {meta && (
        <p className="journey-chapter__meta">
          {text(stop.dates) && <span className="journey-chapter__dates">{text(stop.dates)}</span>}
          {text(stop.dates) && text(stop.place) && (
            <span className="journey-chapter__sep" aria-hidden="true">
              {" · "}
            </span>
          )}
          {text(stop.place) && <span className="journey-chapter__place">{text(stop.place)}</span>}
        </p>
      )}
      <h2 id={headingId} className="journey-chapter__title" {...title.props}>
        {title.words}
      </h2>
      {organisation.words && (
        <p className="journey-chapter__org" {...organisation.props}>
          {organisation.words}
        </p>
      )}
      {summary.words && (
        <p className="journey-chapter__summary" {...summary.props}>
          {summary.words}
        </p>
      )}
      {shownHighlights.length > 0 && (
        <ul className="journey-chapter__highlights">
          {shownHighlights.map((highlight, index) => (
            <li key={index} {...highlight.props}>
              {highlight.words}
            </li>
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
