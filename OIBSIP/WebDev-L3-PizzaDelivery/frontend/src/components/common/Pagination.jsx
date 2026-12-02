import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  disabled = false,
}) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const canPrev = !disabled && currentPage > 1;
  const canNext = !disabled && currentPage < totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-6"
    >
      <p className="text-sm text-[var(--color-ink-muted)]">
        Page <span className="font-semibold text-[var(--color-ink)]">{currentPage}</span> of{' '}
        <span className="font-semibold text-[var(--color-ink)]">{totalPages}</span>
      </p>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(currentPage - 1)}
          className="btn btn-outline py-2 px-3.5 text-xs"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(currentPage + 1)}
          className="btn btn-outline py-2 px-3.5 text-xs"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
