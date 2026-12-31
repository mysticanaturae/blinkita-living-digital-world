import "./ExpandableSection.css";

export default function ExpandableSection({
  eyebrow,
  title,
  description,
  children,
  className = "",
  defaultOpen = false,
  titleAs = "h2",
  id
}) {
  const TitleTag = titleAs;

  return (
    <details
      id={id}
      className={`living-disclosure ${className}`.trim()}
      open={defaultOpen || undefined}
    >
      <summary className="living-disclosure-summary">
        <span className="living-disclosure-heading">
          {eyebrow && <span className="living-disclosure-eyebrow">{eyebrow}</span>}
          <TitleTag>{title}</TitleTag>
          {description && <small>{description}</small>}
        </span>
        <span className="living-disclosure-toggle" aria-hidden="true">+</span>
      </summary>
      <div className="living-disclosure-content">
        {children}
      </div>
    </details>
  );
}
