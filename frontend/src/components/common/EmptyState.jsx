import { Link } from "react-router-dom";
import "./EmptyState.css";

const EmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) => {
  return (
    <section className="ui-empty-state">
      {icon && <div className="ui-empty-icon">{icon}</div>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="ui-empty-cta">
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button type="button" onClick={onAction} className="ui-empty-cta">
          {actionLabel}
        </button>
      )}
    </section>
  );
};

export default EmptyState;
