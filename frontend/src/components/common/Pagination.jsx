import "./Pagination.css";

const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);

  return pages;
};

const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  totalItems = null,
  pageSize = null,
  hasPrevPage = currentPage > 1,
  hasNextPage = currentPage < totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1 && (totalItems === null || totalItems === 0)) {
    return null;
  }

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="ui-pagination-wrap">
      {totalItems !== null && pageSize ? (
        <p className="ui-pagination-summary">
          Showing{" "}
          <strong>{Math.min((currentPage - 1) * pageSize + 1, totalItems)}</strong>
          –<strong>{Math.min(currentPage * pageSize, totalItems)}</strong> of{" "}
          <strong>{totalItems}</strong>
        </p>
      ) : null}

      {totalPages > 1 && (
        <div className="ui-pagination">
          <button
            type="button"
            disabled={!hasPrevPage}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Previous
          </button>

          {pageNumbers.map((page, index) =>
            page === "..." ? (
              <span className="ui-pagination-ellipsis" key={`ellipsis-${index}`}>
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                className={page === currentPage ? "active" : ""}
                onClick={() => onPageChange(page)}
              >
                {page}
              </button>
            )
          )}

          <button
            type="button"
            disabled={!hasNextPage}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Pagination;
