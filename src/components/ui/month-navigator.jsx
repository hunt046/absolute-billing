'use client';

import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatMonthLabel, shiftMonth, today } from '@/lib/utils';

const MONTH_CHIPS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Reliable, cross-browser month switcher with 1-tap Previous/Next controls,
 * a Year + 12-month grid popover, and an optional All-Time toggle.
 */
export function MonthNavigator({ value, onChange, allowAllTime = false, className = '' }) {
  const currentYm = today().slice(0, 7);
  const isAllTime = allowAllTime && value === 'all';
  const activeYm = /^\d{4}-\d{2}$/.test(String(value || '')) ? value : currentYm;

  const [lastMonth, setLastMonth] = useState(activeYm);
  const [open, setOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(activeYm.slice(0, 4)));
  const rootRef = useRef(null);

  useEffect(() => {
    if (/^\d{4}-\d{2}$/.test(String(value || ''))) {
      setLastMonth(value);
      setPickerYear(Number(value.slice(0, 4)));
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleStep = (delta) => {
    const base = isAllTime ? lastMonth : activeYm;
    onChange(isAllTime && delta === -1 ? base : shiftMonth(base, delta));
    setOpen(false);
  };

  const handleSelectMonth = (monthIndex) => {
    const nextYm = `${pickerYear}-${String(monthIndex + 1).padStart(2, '0')}`;
    onChange(nextYm);
    setOpen(false);
  };

  const toggleAllTime = () => {
    if (isAllTime) {
      onChange(lastMonth);
    } else {
      onChange('all');
    }
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn('relative inline-flex max-w-full flex-wrap items-center gap-1.5', className)}>
      {/* Prev / Month-Year Dropdown / Next */}
      <div className="inline-flex h-10 items-center rounded-xl border border-border bg-card p-0.5 shadow-sm">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          aria-label="Previous month"
          title="Previous month"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setPickerYear(Number((isAllTime ? lastMonth : activeYm).slice(0, 4)));
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          aria-label="Choose month and year"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70"
        >
          <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="whitespace-nowrap sm:hidden">
            {isAllTime ? 'All-Time' : formatMonthLabel(activeYm, 'short')}
          </span>
          <span className="hidden whitespace-nowrap sm:inline">
            {isAllTime ? 'All-Time' : formatMonthLabel(activeYm, 'long')}
          </span>
          <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
        </button>

        <button
          type="button"
          onClick={() => handleStep(1)}
          aria-label="Next month"
          title="Next month"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Quick All-Time Toggle Pill */}
      {allowAllTime && (
        <button
          type="button"
          onClick={toggleAllTime}
          className={cn(
            'inline-flex h-10 shrink-0 items-center rounded-xl border px-3 text-xs font-bold transition-colors active:scale-95',
            isAllTime
              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
              : 'border-border bg-card text-muted-foreground hover:text-foreground'
          )}
        >
          All-Time
        </button>
      )}

      {/* Clean Year + 12-Month Grid Popover */}
      {open && (
        <div className="absolute left-0 top-11 z-50 w-[264px] rounded-2xl border border-border bg-card p-3 shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerYear((y) => y - 1)}
              aria-label="Previous year"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-sm font-bold text-foreground">{pickerYear}</span>
            <button
              type="button"
              onClick={() => setPickerYear((y) => y + 1)}
              aria-label="Next year"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {MONTH_CHIPS.map((label, idx) => {
              const chipYm = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
              const isSelected = !isAllTime && chipYm === activeYm;
              const isCurrent = chipYm === currentYm;
              return (
                <button
                  key={chipYm}
                  type="button"
                  onClick={() => handleSelectMonth(idx)}
                  className={cn(
                    'relative h-8 rounded-lg text-xs font-semibold transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : isCurrent
                        ? 'border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20'
                        : 'text-foreground hover:bg-secondary'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2">
            <button
              type="button"
              onClick={() => {
                onChange(currentYm);
                setOpen(false);
              }}
              className="text-[11px] font-bold text-primary hover:underline"
            >
              This Month
            </button>
            {allowAllTime && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setOpen(false);
                }}
                className="text-[11px] font-bold text-muted-foreground hover:text-foreground"
              >
                Show All-Time
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
