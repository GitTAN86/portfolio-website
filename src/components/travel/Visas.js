import { journeyLabels } from "@/lib/journey/labels";
import { certificationsFor, visasFor } from "@/lib/travel/toTravelWorld";

const tilt = (index) => `${((index * 37) % 9) - 4}deg`;

// Skills: the next passport pages. Each skill area is a visa stamp; the
// certifications are round entry stamps.
export default function Visas({ data, locale }) {
  const labels = journeyLabels(locale);
  const visas = visasFor(data, locale);
  const entries = certificationsFor(data, locale);
  if (visas.length === 0 && entries.length === 0) return null;

  return (
    <section id="skills" className="travel-section" aria-labelledby="skills-title">
      <div className={`spread${entries.length === 0 || visas.length === 0 ? " spread--single" : ""}`} data-open="true">
        {visas.length > 0 && (
          <article className="spread__page">
            <h2 id="skills-title" className="spread__title">
              {labels.visasTitle}
            </h2>
            <p className="spread__sub">{labels.visasSub}</p>
            <ul className="visas">
              {visas.map((visa, index) => (
                <li key={index} className={`visa ink-${index % 4}`} style={{ "--tilt": tilt(index) }}>
                  <h3>{visa.title}</h3>
                  {visa.text && <p>{visa.text}</p>}
                </li>
              ))}
            </ul>
            <span className="spread__number" aria-hidden="true">4</span>
          </article>
        )}
        {entries.length > 0 && (
          <article className="spread__page">
            <h2 id={visas.length === 0 ? "skills-title" : undefined} className="spread__title">
              {labels.entryTitle}
            </h2>
            <p className="spread__sub">{labels.entrySub}</p>
            <ul className="entry-stamps">
              {entries.map((entry, index) => (
                <li key={index} className={`entry-stamp ink-${(index + 1) % 4}`} style={{ "--tilt": tilt(index + 3) }}>
                  {entry.issuer && <strong>{entry.issuer}</strong>}
                  <span>{entry.name}</span>
                </li>
              ))}
            </ul>
            <span className="spread__number" aria-hidden="true">5</span>
          </article>
        )}
      </div>
    </section>
  );
}
