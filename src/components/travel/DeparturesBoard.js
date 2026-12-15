"use client";

import { useEffect, useRef } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { boardFor } from "@/lib/travel/toTravelWorld";
import Backdrop from "./Backdrop";

/** Whether the page has a Projects section (board, lounge or both). */
export const hasBoard = (data, locale) => {
  const { projects, awards } = boardFor(data, locale);
  return projects.length > 0 || awards.length > 0;
};

// One project's name as split-flap letters, grouped by word so a long name
// wraps between words (the space is a gap, so no row ends in a blank tile);
// long names get smaller tiles. Screen readers get the name once, as text;
// the flaps are decoration.
const LONG_NAME = 14;
function Flaps({ name, offset }) {
  const words = name.split(" ").filter(Boolean);
  let index = offset;
  return (
    <>
      <span className="visually-hidden">{name}</span>
      <span className={`flap${name.length > LONG_NAME ? " flap--long" : ""}`} aria-hidden="true">
        {words.map((word, w) => (
          <span key={w} className="flap__word">
            {Array.from(word).map((letter, l) => (
              <span key={l} className="flap__letter" style={{ "--i": index++ }}>
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}

// Text in another language than the page (an untranslated fallback).
const langProps = (lang, locale) => (lang && lang !== locale ? { lang, dir: lang === "fa" ? "rtl" : "ltr" } : {});

function Status({ project, labels }) {
  const { kind, text } = project.status;
  const shown = kind === "custom" ? text : kind === "live" ? labels.statusLive : labels.statusRequest;
  return (
    <td className="board__status" data-status={kind}>
      {project.url ? (
        <a href={project.url} target="_blank" rel="noopener noreferrer">
          {shown}
          {kind === "live" && <span aria-hidden="true">{"\u00a0·\u00a0"}{labels.visitProject}</span>}
          <span className="visually-hidden">
            {" "}
            {project.name} ({labels.opensNewTab})
          </span>
        </a>
      ) : (
        <span>{shown}</span>
      )}
    </td>
  );
}

/**
 * Projects as an airport departures board: one row per project, the names
 * flipping in once when the board first comes into view (not with reduced
 * motion). Awards sit below as lounge passes.
 */
export default function DeparturesBoard({ data, locale }) {
  const boardRef = useRef(null);
  const labels = journeyLabels(locale);
  const { projects, awards } = boardFor(data, locale);

  useEffect(() => {
    const board = boardRef.current;
    if (!board || board.dataset.flipped) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          board.dataset.flipped = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(board);
    return () => observer.disconnect();
  }, [projects.length]);

  if (projects.length === 0 && awards.length === 0) return null;

  const heading = (
    <header className="board__head">
      <h2 id="projects-title">
        <i className="fa-solid fa-plane-departure" aria-hidden="true"></i>
        {labels.departures}
      </h2>
      <p className="board__sub">{labels.departuresSub}</p>
    </header>
  );

  return (
    <section id="projects" className="departures" aria-labelledby="projects-title">
      <Backdrop name="terminal" />
      {projects.length > 0 ? (
        <div ref={boardRef} className="board">
          {heading}
          <table className="board__table">
            <thead>
              <tr>
                <th scope="col">{labels.colDestination}</th>
                <th scope="col">{labels.colWhat}</th>
                <th scope="col">{labels.colBuilt}</th>
                <th scope="col">{labels.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project, index) => (
                <tr key={`${project.name}-${index}`} className="board__row">
                  <th scope="row" className="board__name">
                    <Flaps name={project.name} offset={index * 4} />
                  </th>
                  <td className="board__what" {...langProps(project.summaryLang, locale)}>
                    {project.summary}
                  </td>
                  <td className="board__built" dir="ltr">
                    {project.tags.length > 0 && (
                      <ul>
                        {project.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <Status project={project} labels={labels} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="departures__head">{heading}</div>
      )}
      {awards.length > 0 && (
        <ul className="lounge" aria-label={labels.awards}>
          {awards.map((award, index) => (
            <li key={index} className="lounge__pass">
              <i className={`fa-solid ${index % 2 ? "fa-award" : "fa-trophy"}`} aria-hidden="true"></i>
              <span>
                <strong {...langProps(award.titleLang, locale)}>{award.title}</strong>
                {award.year && <small>{award.year}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
