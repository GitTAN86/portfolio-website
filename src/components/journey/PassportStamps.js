import { pickText } from "@/lib/journey/normalize";

// Skills collected along the way, drawn as passport stamps.
export default function PassportStamps({ stamps, locale, label }) {
  const shown = stamps.filter((stamp) => pickText(stamp.label, locale));
  if (shown.length === 0) return null;
  return (
    <section className="journey-stamps" aria-label={label}>
      <ul className="journey-stamps__list">
        {shown.map((stamp, index) => (
          <li key={index} className="journey-stamp" style={{ "--stamp-tilt": `${((index * 37) % 13) - 6}deg` }}>
            {stamp.icon && <i className={stamp.icon} aria-hidden="true"></i>}
            <span>{pickText(stamp.label, locale)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
