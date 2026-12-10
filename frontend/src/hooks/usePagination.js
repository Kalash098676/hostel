import { useState } from "react";

/**
 * Client-side pagination. The page is clamped, so when a filter shrinks the list
 * the view never points past the last page.
 */
export function usePagination(items, pageSize = 20) {
  const [page, setPage] = useState(1);
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  return {
    page: current,
    pageCount,
    total,
    pageSize,
    start,
    pageItems: items.slice(start, start + pageSize),
    setPage,
  };
}
