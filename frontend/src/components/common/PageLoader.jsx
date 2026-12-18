import "./PageLoader.css";

export const PageLoader = ({ message = "Loading..." }) => (
  <div className="ui-page-loader" role="status" aria-live="polite">
    <div className="ui-spinner" />
    <span>{message}</span>
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="ui-skeleton-grid" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <div className="ui-skeleton-card" key={index}>
        <div className="ui-skeleton-img" />
        <div className="ui-skeleton-line short" />
        <div className="ui-skeleton-line" />
        <div className="ui-skeleton-line medium" />
        <div className="ui-skeleton-btn" />
      </div>
    ))}
  </div>
);

export default PageLoader;
