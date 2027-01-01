'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Receipt } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { MonthNavigator } from '@/components/ui/month-navigator';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import {
  EXPENSE_CATEGORIES,
  formatDate,
  formatMoney,
  formatMonthLabel,
  matchesMonth,
  normalizeExpenseCategory,
  today
} from '@/lib/utils';

const EXPENSES_PAGE_SIZE = 8;

export function ExpensesView({ expenses, month, onMonthChange, onCreateExpense, onDeleteExpense }) {
  const [openAdd, setOpenAdd] = useState(false);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({
    cat: EXPENSE_CATEGORIES[0],
    note: '',
    a: '',
    d: today(),
    mode: 'Cash'
  });
  const [saving, setSaving] = useState(false);

  const isAllTime = month === 'all';
  const monthRows = useMemo(
    () =>
      expenses
        .filter((e) => isAllTime || matchesMonth(e.d, month))
        .slice()
        .sort((a, b) => String(b.d).localeCompare(String(a.d))),
    [expenses, month, isAllTime]
  );

  const total = useMemo(
    () => monthRows.reduce((s, e) => s + Number(e.a || 0), 0),
    [monthRows]
  );

  const byCategory = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((cat) => {
        const sum = monthRows
          .filter((e) => normalizeExpenseCategory(e.cat) === cat)
          .reduce((s, e) => s + Number(e.a || 0), 0);
        return { cat, sum };
      }),
    [monthRows]
  );

  useEffect(() => {
    setPage(1);
  }, [month]);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(monthRows.length / EXPENSES_PAGE_SIZE));
    if (page > maxP) setPage(maxP);
  }, [monthRows.length, page]);

  const pagedRows = useMemo(
    () => monthRows.slice((page - 1) * EXPENSES_PAGE_SIZE, page * EXPENSES_PAGE_SIZE),
    [monthRows, page]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(form.a);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setSaving(true);
    try {
      await onCreateExpense({
        cat: form.cat,
        note: form.note.trim(),
        a: amount,
        d: form.d,
        mode: form.mode
      });
      if (month !== 'all') onMonthChange(form.d.slice(0, 7));
      setForm({ cat: EXPENSE_CATEGORIES[0], note: '', a: '', d: today(), mode: 'Cash' });
      setOpenAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide">
            Gym Expenses
          </h2>
          <p className="text-xs text-muted-foreground">
            {isAllTime ? 'All-Time' : formatMonthLabel(month)} Total:{' '}
            <b className="font-mono text-foreground">{formatMoney(total)}</b>
          </p>
        </div>
        <Button className="shrink-0" onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4 shrink-0" />
          Add Expense
        </Button>
      </div>

      <MonthNavigator value={month} onChange={onMonthChange} allowAllTime />

      {/* Responsive 2-col layout on desktop */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        {/* Category breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {byCategory.map(({ cat, sum }) => {
              const pct = total > 0 ? Math.round((sum / total) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{cat}</span>
                    <span className="font-mono font-semibold">{formatMoney(sum)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Entries list */}
        {monthRows.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
              <Receipt className="h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-semibold">No expenses recorded for this month</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              {pagedRows.map((e) => (
                <Card key={e.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand">{normalizeExpenseCategory(e.cat)}</Badge>
                        <span className="font-mono text-xs text-muted-foreground">{formatDate(e.d)}</span>
                        {e.mode && (
                          <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                            · {e.mode}
                          </span>
                        )}
                      </div>
                      {e.note && <p className="mt-1 truncate text-xs text-muted-foreground">{e.note}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-orange-600 dark:text-orange-400">
                        {formatMoney(e.a)}
                      </span>
                      <ConfirmDeleteButton label="" onConfirm={() => onDeleteExpense(e.id)} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Pagination
              page={page}
              totalItems={monthRows.length}
              pageSize={EXPENSES_PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <Sheet open={openAdd} onClose={() => setOpenAdd(false)} title="Record New Expense">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label>Category</Label>
            <Select value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Payee / Notes (Staff, Trainer, Bill)</Label>
            <Input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="e.g. Akash Salary / Electricity"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label>Amount ₹ *</Label>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={form.a}
                onChange={(e) => setForm({ ...form, a: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Date *</Label>
              <Input
                type="date"
                value={form.d}
                onChange={(e) => setForm({ ...form, d: e.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <Label>Mode</Label>
            <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank">Bank</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button type="button" variant="outline" className="w-full" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save Expense'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
