import { certificationsFor, holderPagesFor, recordFor, visasFor } from "@/lib/travel/toTravelWorld";

// The passport's content as sections of small units (a photo, a title, a
// sentence, a record row, a visa, a stamp). PinnedPassport measures the units
// and lays each section out over as many pages as it needs, so a page never
// scrolls inside; without pagination each section is one page.

const splitSentences = (paragraph, locale) => {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segments = Array.from(new Intl.Segmenter(locale, { granularity: "sentence" }).segment(paragraph), (part) => part.segment.trim());
    const sentences = segments.filter(Boolean);
    if (sentences.length) return sentences;
  }
  return paragraph.match(/[^.!?؟]+[.!?؟]*\s*/g)?.map((part) => part.trim()).filter(Boolean) || [paragraph];
};

const hash = (text) => {
  let value = 7;
  for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
};

// Hand-stamped look: shape, ink, tilt and a small nudge, the same on every
// render (server and browser) for the same stamp.
const SHAPES = ["circle", "rect", "oval", "badge"];
const INKS = ["red", "blue", "violet", "green", "black"];
const TILTS = [-12, 7, -4, 13, -9, 3, 10, -14, 5, -6];
const NUDGES = [-10, 6, -3, 9, -7, 2, 8, -5];
const stampLook = (entry, index) => {
  const h = hash(`${entry.issuer}|${entry.name}`);
  return {
    shape: SHAPES[(index + h) % SHAPES.length],
    ink: INKS[(index * 2 + h) % INKS.length],
    tilt: TILTS[(index * 3 + h) % TILTS.length],
    dx: NUDGES[(index + h) % NUDGES.length],
    dy: NUDGES[(index * 5 + h + 3) % NUDGES.length],
  };
};

/**
 * The sections in page order. Each has a `group` (holder, record, visas,
 * entry): the group's first page carries the real heading.
 */
export function passportSections(data, locale, { showAbout = true, showSkills = true } = {}) {
  const sections = [];
  if (showAbout) {
    holderPagesFor(data, locale).forEach((slide, slideIndex) => {
      const units = [];
      if (slide.image) units.push({ type: "photo", src: slide.image });
      if (slide.title) units.push({ type: "name", text: slide.title });
      slide.paragraphs.forEach((paragraph, para) =>
        splitSentences(paragraph, locale).forEach((text) => units.push({ type: "sentence", para, text }))
      );
      sections.push({ key: `holder-${slideIndex}`, group: "holder", kind: "holder", units, locale });
    });
    sections.push({ key: "record", group: "record", kind: "record", units: recordFor(data, locale), locale });
  }
  if (showSkills) {
    const visas = visasFor(data, locale);
    if (visas.length) sections.push({ key: "visas", group: "visas", kind: "visas", units: visas });
    const entries = certificationsFor(data, locale).map((entry, index) => ({ ...entry, look: stampLook(entry, index) }));
    if (entries.length) sections.push({ key: "entry", group: "entry", kind: "entry", units: entries });
  }
  return sections;
}

const HEADINGS = {
  holder: { id: "about-title", title: "holderTitle", sub: "holderSub" },
  record: { id: "record-title", title: "recordTitle", sub: "recordSub" },
  visas: { id: "skills-title", title: "visasTitle", sub: "visasSub" },
  entry: { id: "entry-title", title: "entryTitle", sub: "entrySub" },
};

// `mark` adds data-unit indexes for measuring; the measuring copy has no ids.
function Units({ section, from, to, mark }) {
  const unitProps = (index) => (mark ? { "data-unit": index } : {});
  const slice = section.units.slice(from, to).map((unit, offset) => ({ unit, index: from + offset }));

  if (section.kind === "holder") {
    const photo = slice.find(({ unit }) => unit.type === "photo");
    const name = slice.find(({ unit }) => unit.type === "name");
    const paragraphs = [];
    slice
      .filter(({ unit }) => unit.type === "sentence")
      .forEach((item) => {
        const last = paragraphs[paragraphs.length - 1];
        if (last && last.para === item.unit.para) last.items.push(item);
        else paragraphs.push({ para: item.unit.para, items: [item] });
      });
    return (
      <div className="holder">
        {photo && <img {...unitProps(photo.index)} className="holder__photo" src={photo.unit.src} alt="" loading="lazy" decoding="async" />}
        {name && (
          <h3 {...unitProps(name.index)} className="holder__name">
            {name.unit.text}
          </h3>
        )}
        {paragraphs.length > 0 && (
          <div className="holder__text">
            {paragraphs.map(({ para, items }) => (
              <p key={`${para}-${items[0].index}`}>
                {items.map(({ unit, index }, i) =>
                  mark ? (
                    <span key={index} data-unit={index}>
                      {i ? " " : ""}
                      {unit.text}
                    </span>
                  ) : (
                    (i ? " " : "") + unit.text
                  )
                )}
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section.kind === "record") {
    return (
      <ol className="record" start={from + 1}>
        {slice.map(({ unit: row, index }) => (
          <li key={row.id ?? index} {...unitProps(index)} className={row.upcoming ? "record__next" : undefined}>
            <span className="record__year">{row.upcoming ? section.upcomingLabel : row.year}</span>
            <span className="record__entry">
              <strong>{row.place}</strong>
              <span className="record__line" {...(row.lineLang && row.lineLang !== section.locale ? { lang: row.lineLang, dir: "ltr" } : {})}>
                {row.line}
              </span>
            </span>
          </li>
        ))}
      </ol>
    );
  }

  if (section.kind === "visas") {
    return (
      <ul className="visas">
        {slice.map(({ unit: visa, index }) => (
          <li key={index} {...unitProps(index)} className="visa" style={{ "--tilt": `${TILTS[index % TILTS.length] / 6}deg` }}>
            <h3>{visa.title}</h3>
            {visa.text && <p>{visa.text}</p>}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="entry-stamps">
      {slice.map(({ unit: entry, index }) => (
        <li
          key={index}
          {...unitProps(index)}
          className={`entry-stamp entry-stamp--${entry.look.ink}`}
          data-shape={entry.look.shape}
          style={{ "--tilt": `${entry.look.tilt}deg`, "--dx": `${entry.look.dx}px`, "--dy": `${entry.look.dy}px` }}
        >
          <div className="entry-stamp__ink">
            <i className="fa-solid fa-plane-arrival entry-stamp__icon" aria-hidden="true"></i>
            {entry.issuer && <strong>{entry.issuer}</strong>}
            <span>{entry.name}</span>
            <i className="entry-stamp__rule" aria-hidden="true"></i>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * One passport page: a section's units from `from` to `to`. The first page
 * of a group carries the heading; later pages repeat it for the eye only.
 */
export function PassportPage({ section, from = 0, to, number, labels, first, mark = false }) {
  const heading = HEADINGS[section.group];
  const end = to ?? section.units.length;
  const view = section.kind === "record" ? { ...section, upcomingLabel: labels.upcoming } : section;
  return (
    <article className="passport-page" aria-labelledby={mark ? undefined : heading.id}>
      {first && !mark ? (
        <h2 id={heading.id} className="passport-page__title">
          {labels[heading.title]}
        </h2>
      ) : (
        <p className="passport-page__title" aria-hidden="true">
          {labels[heading.title]}
        </p>
      )}
      <p className="passport-page__sub">{labels[heading.sub]}</p>
      <Units section={view} from={from} to={end} mark={mark} />
      {number != null && (
        <span className="passport-page__number" aria-hidden="true">
          {number}
        </span>
      )}
    </article>
  );
}
