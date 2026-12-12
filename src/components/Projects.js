import { pickText } from "@/lib/journey/normalize";
import { journeyLabels } from "@/lib/journey/labels";

// Projects and awards from the journey content; each part has its own
// show/hide switch in the admin, and the section goes when both are off.
export const hasProjectsSection = (journey) =>
  Boolean(
    (journey?.projects?.visible && journey.projects.items.length > 0) ||
      (journey?.awards?.visible && journey.awards.items.length > 0)
  );

export default function Projects({ journey, locale }) {
  if (!hasProjectsSection(journey)) return null;
  const labels = journeyLabels(locale);
  const text = (value) => pickText(value, locale);
  const projects = journey.projects.visible ? journey.projects.items : [];
  const awards = journey.awards.visible ? journey.awards.items.filter((award) => text(award.title)) : [];

  return (
    <section id="projects" className="projects scroll-section" aria-labelledby="projects-title">
      <div className="content-wrapper">
        <h2 id="projects-title" className="section-title">{labels.projects}</h2>
        {projects.length > 0 && (
          <ul className="projects__grid">
            {projects.map((project) => (
              <li key={project.name} className="project-card glass-card">
                <h3>{project.name}</h3>
                {text(project.summary) && <p>{text(project.summary)}</p>}
                {project.tags.length > 0 && (
                  <ul className="project-card__tags">
                    {project.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                )}
                {project.url && (
                  <a className="project-card__link" href={project.url} target="_blank" rel="noopener noreferrer">
                    {labels.visit}
                    <span className="visually-hidden"> {project.name} (opens in a new tab)</span>
                    <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        {awards.length > 0 && (
          <>
            <h3 className="projects__awards-title">{labels.awards}</h3>
            <ul className="projects__awards">
              {awards.map((award, index) => (
                <li key={index} className="award">
                  <i className="fa-solid fa-trophy" aria-hidden="true"></i>
                  <span className="award__title">{text(award.title)}</span>
                  {award.year && <span className="award__year">{award.year}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
