// One account, several company names: each merger is a badge, in order.
export default function CompanyBadges({ badges }) {
  if (badges.length === 0) return null;
  return (
    <ol className="journey-badges">
      {badges.map((badge, index) => (
        <li key={index} className="journey-badge" style={{ "--badge-index": index }}>
          <span className="journey-badge__year">{badge.year}</span>
          <span className="journey-badge__name">{badge.name}</span>
        </li>
      ))}
    </ol>
  );
}
