'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

export function Pagination({
  page,
  totalItems,
  pageSize = 8,
  onPageChange,
  className
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const getPages = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [1];
    if (safePage > 3) pages.push('...');
    for (let p = Math.max(2, safePage - 1); p <= Math.min(totalPages - 1, safePage + 1); p++) {
      pages.push(p);
    }
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card/85 px-3.5 py-2.5 sm:flex-row',
        className
      )}
    >
      <p className="text-xs font-medium text-muted-foreground">
        Showing <b className="font-mono text-foreground">{start}–{end}</b> of{' '}
        <b className="font-mono text-foreground">{totalItems}</b>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1">
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-2.5"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden xs:inline sm:inline">Prev</span>
        </Button>

        {getPages().map((p, idx) =>
          p === '...' ? (
            <span key={`dots-${idx}`} className="px-1.5 text-xs text-muted-foreground">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={cn(
                'flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 font-mono text-xs font-bold transition-transform active:scale-95',
                p === safePage
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'border border-border bg-background/70 text-muted-foreground hover:text-foreground'
              )}
            >
              {p}
            </button>
          )
        )}

        <Button
          size="sm"
          variant="outline"
          className="h-8 px-2.5"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          <span className="hidden xs:inline sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
