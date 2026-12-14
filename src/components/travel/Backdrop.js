// A night-airport scene behind a section: decoration only, so it is hidden
// from screen readers, loads lazily, and phones get a smaller portrait crop.
// The section's own CSS darkens it so the text over it keeps its contrast.
export default function Backdrop({ name }) {
  return (
    <div className={`backdrop backdrop--${name}`} aria-hidden="true">
      <picture>
        <source media="(max-width: 767px)" srcSet={`/images/travel/${name}-720.webp`} />
        <img src={`/images/travel/${name}-1920.webp`} alt="" loading="lazy" decoding="async" width="1920" height="1072" />
      </picture>
    </div>
  );
}
