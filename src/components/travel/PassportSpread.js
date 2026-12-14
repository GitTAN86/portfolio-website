"use client";

import { useEffect, useRef, useState } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { holderPagesFor, recordFor } from "@/lib/travel/toTravelWorld";

// About: the passport opens. One page is the holder (photo and story from
// the About slides, one page per slide), the other the travel record built
// from the Journey's stops.
export default function PassportSpread({ data, locale }) {
  const labels = journeyLabels(locale);
  const pages = holderPagesFor(data, locale);
  const record = recordFor(data, locale);
  const [pageIndex, setPageIndex] = useState(0);
  const spreadRef = useRef(null);
  const page = pages[Math.min(pageIndex, Math.max(0, pages.length - 1))];
  const turn = (step) => setPageIndex((index) => (index + step + pages.length) % pages.length);

  // The passport opens once, the first time it comes into view.
  useEffect(() => {
    const spread = spreadRef.current;
    if (!spread || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        spread.dataset.open = "true";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -20% 0px" }
    );
    observer.observe(spread);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="about" className="travel-section" aria-labelledby="about-title">
      <div ref={spreadRef} className="spread">
        <article className="spread__page">
          <h2 id="about-title" className="spread__title">
            {labels.holderTitle}
          </h2>
          <p className="spread__sub">{labels.holderSub}</p>
          {page && (
            <div className="holder">
              {page.image && <img className="holder__photo" src={page.image} alt="" loading="lazy" decoding="async" />}
              {page.title && <h3 className="holder__name">{page.title}</h3>}
              <div className="holder__text" aria-live="polite">
                {page.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          )}
          {pages.length > 1 && (
            <div className="holder__turn">
              <button type="button" className="holder__turn-btn" onClick={() => turn(-1)} aria-label={labels.prevPage}>
                <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
              </button>
              <span className="holder__count">
                {pageIndex + 1} / {pages.length}
              </span>
              <button type="button" className="holder__turn-btn" onClick={() => turn(1)} aria-label={labels.nextPage}>
                <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
          )}
          <span className="spread__number" aria-hidden="true">2</span>
        </article>

        <article className="spread__page">
          <h2 className="spread__title">{labels.recordTitle}</h2>
          <p className="spread__sub">{labels.recordSub}</p>
          <ol className="record">
            {record.map((row) => (
              <li key={row.id}>
                <span className="record__year">{row.upcoming ? labels.upcoming : row.year}</span>
                <span className="record__entry">
                  <strong>{row.place}</strong>
                  {row.line}
                </span>
              </li>
            ))}
          </ol>
          <span className="spread__number" aria-hidden="true">3</span>
        </article>
      </div>
    </section>
  );
}
