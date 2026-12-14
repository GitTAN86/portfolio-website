"use client";

import { useState } from "react";
import { certificationsFor, holderPagesFor, recordFor, visasFor } from "@/lib/travel/toTravelWorld";

// The four passport pages after the data page: the holder (About slides),
// the travel record (from the Journey), visas (skills) and entry stamps
// (certifications). PinnedPassport arranges and turns them.

export function HolderPage({ data, locale, labels, number }) {
  const pages = holderPagesFor(data, locale);
  const [pageIndex, setPageIndex] = useState(0);
  const page = pages[Math.min(pageIndex, Math.max(0, pages.length - 1))];
  const turn = (step) => setPageIndex((index) => (index + step + pages.length) % pages.length);
  return (
    <article className="passport-page" aria-labelledby="about-title">
      <h2 id="about-title" className="passport-page__title">
        {labels.holderTitle}
      </h2>
      <p className="passport-page__sub">{labels.holderSub}</p>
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
      <span className="passport-page__number" aria-hidden="true">{number}</span>
    </article>
  );
}

export function RecordPage({ data, locale, labels, number }) {
  const record = recordFor(data, locale);
  return (
    <article className="passport-page" aria-labelledby="record-title">
      <h2 id="record-title" className="passport-page__title">
        {labels.recordTitle}
      </h2>
      <p className="passport-page__sub">{labels.recordSub}</p>
      <ol className="record">
        {record.map((row) => (
          <li key={row.id} className={row.upcoming ? "record__next" : undefined}>
            <span className="record__year">{row.upcoming ? labels.upcoming : row.year}</span>
            <span className="record__entry">
              <strong>{row.place}</strong>
              {row.line}
            </span>
          </li>
        ))}
      </ol>
      <span className="passport-page__number" aria-hidden="true">{number}</span>
    </article>
  );
}

export function VisasPage({ data, locale, labels, number }) {
  const visas = visasFor(data, locale);
  return (
    <article className="passport-page" aria-labelledby="skills-title">
      <h2 id="skills-title" className="passport-page__title">
        {labels.visasTitle}
      </h2>
      <p className="passport-page__sub">{labels.visasSub}</p>
      <ul className="visas">
        {visas.map((visa, index) => (
          <li key={index} className="visa">
            <h3>{visa.title}</h3>
            {visa.text && <p>{visa.text}</p>}
          </li>
        ))}
      </ul>
      <span className="passport-page__number" aria-hidden="true">{number}</span>
    </article>
  );
}

export function EntryPage({ data, locale, labels, number }) {
  const entries = certificationsFor(data, locale);
  return (
    <article className="passport-page" aria-labelledby="entry-title">
      <h2 id="entry-title" className="passport-page__title">
        {labels.entryTitle}
      </h2>
      <p className="passport-page__sub">{labels.entrySub}</p>
      <ul className="entry-stamps">
        {entries.map((entry, index) => (
          <li key={index} className="entry-stamp">
            {entry.issuer && <strong>{entry.issuer}</strong>}
            <span>{entry.name}</span>
          </li>
        ))}
      </ul>
      <span className="passport-page__number" aria-hidden="true">{number}</span>
    </article>
  );
}
