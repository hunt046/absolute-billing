'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  CalendarRange,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  ShieldCheck,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  Wallet
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { FloatingDock } from '@/components/aceternity/floating-dock';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { PillTabs } from '@/components/ui/tabs';
import { Pagination } from '@/components/ui/pagination';
import { api } from '@/lib/api';
import { DEFAULT_CLUB } from '@/lib/club-constants';
import { buildReportDataset, exportExcelReport } from '@/lib/excel-reports';
import { formatDate, formatDuration, formatMoney, today, toIsoDate } from '@/lib/utils';
import { useTheme } from '@/lib/use-theme';

const PREVIEW_PAGE_SIZE = 8;

const shiftDays = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return toIsoDate(d);
};

export default function AdminReportsPage() {
  const router = useRouter();
  const [club, setClub] = useState(DEFAULT_CLUB);
  const [db, setDb] = useState({ mem: [], tr: [], ex: [] });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);
  const { theme, toggleTheme } = useTheme();

  const [periodType, setPeriodType] = useState('monthly');
  const [dailyDate, setDailyDate] = useState(() => today());
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [fromDate, setFromDate] = useState(() => `${today().slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(() => today());
  const [previewTab, setPreviewTab] = useState('payments');
  const [page, setPage] = useState(1);

  const notify = useCallback((text, tone = 'success') => {
    setToast({ text, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const loadData = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      if (data.user && data.user.role !== 'admin') {
        router.replace('/');
        return;
      }
      if (data.club) setClub(data.club);
      setDb({
        mem: data.mem || [],
        tr: data.tr || [],
        ex: data.ex || []
      });
    } catch (err) {
      if (err?.status === 401) {
        router.replace('/login');
        return;
      }
      notify(err.message || 'Failed to load club records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dataset = useMemo(
    () =>
      buildReportDataset(db, {
        periodType,
        dailyDate,
        month,
        fromDate,
        toDate
      }),
    [db, periodType, dailyDate, month, fromDate, toDate]
  );

  const activeRows = useMemo(() => {
    if (previewTab === 'payments') return dataset.payments;
    if (previewTab === 'expenses') return dataset.expenses;
    if (previewTab === 'members') return dataset.members;
    return dataset.trainers;
  }, [dataset, previewTab]);

  useEffect(() => {
    setPage(1);
  }, [previewTab, periodType, dailyDate, month, fromDate, toDate]);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(activeRows.length / PREVIEW_PAGE_SIZE));
    if (page > maxP) setPage(maxP);
  }, [activeRows.length, page]);

  const pagedRows = useMemo(
    () => activeRows.slice((page - 1) * PREVIEW_PAGE_SIZE, page * PREVIEW_PAGE_SIZE),
    [activeRows, page]
  );

  const handleDownload = async () => {
    setExporting(true);
    try {
      const fileName = await exportExcelReport(dataset, club);
      notify(`Downloaded ${fileName}`);
    } catch (err) {
      notify(err?.message || 'Failed to generate Excel report.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  const applyCustomPreset = (preset) => {
    const nowIso = today();
    setPeriodType('custom');
    if (preset === 'today') {
      setFromDate(nowIso);
      setToDate(nowIso);
    } else if (preset === '7d') {
      setFromDate(shiftDays(6));
      setToDate(nowIso);
    } else if (preset === '30d') {
      setFromDate(shiftDays(29));
      setToDate(nowIso);
    } else if (preset === 'month') {
      setFromDate(`${nowIso.slice(0, 7)}-01`);
      setToDate(nowIso);
    } else if (preset === 'year') {
      setFromDate(`${nowIso.slice(0, 4)}-01-01`);
      setToDate(nowIso);
    }
  };

  const { summary, range } = dataset;

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <BackgroundBeams />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-x-clip md:rounded-3xl md:border md:border-border/90 md:bg-background/80 md:shadow-[0_24px_80px_-20px_rgba(29,78,216,0.22)] md:backdrop-blur-2xl dark:md:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
        {/* Sticky Top Bar */}
        <header className="safe-top sticky top-0 z-30 border-b border-border/80 bg-card/85 px-4 pb-3 backdrop-blur-xl sm:px-6 md:rounded-t-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href="/"
                prefetch={false}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background/80 px-2.5 text-xs font-semibold text-muted-foreground hover:text-primary active:scale-95"
                aria-label="Back to Billing"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Billing</span>
              </Link>
              <img
                src={club?.logoUrl || '/logo.jpg'}
                alt={`${club?.name || DEFAULT_CLUB.name} Logo`}
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-primary/35"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold uppercase leading-none tracking-wide">
                  EXCEL REPORTS
                </h1>
                <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-widest text-primary">
                  {club?.name || DEFAULT_CLUB.name} · Export Center
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/admin/users"
                prefetch={false}
                className="flex h-9 items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-500/10 px-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground active:scale-95"
                aria-label="User Management"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Users</span>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground hover:text-primary active:scale-95"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-blue-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground hover:text-red-500 active:scale-95"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Floating Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className={`fixed inset-x-4 top-16 z-50 mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-full border px-4 py-1.5 text-center text-xs font-semibold shadow-lg backdrop-blur-xl ${
                toast.tone === 'error'
                  ? 'border-red-500/40 bg-red-600 text-white'
                  : 'border-blue-500/35 bg-primary text-primary-foreground'
              }`}
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Body */}
        <main className="flex-1 space-y-4 px-3.5 pb-28 pt-4 sm:px-6 sm:pt-6">
          {/* Header Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide sm:text-2xl">
                Accounting & Billing Reports
              </h2>
              <p className="text-xs text-muted-foreground">
                Multi-sheet .xlsx (Summary, Collections, Expenses, Members, Trainers PT)
              </p>
            </div>
            <MovingBorderButton
              onClick={handleDownload}
              className="h-10 px-3.5 text-xs sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{exporting ? 'Generating...' : 'Download Excel (.xlsx)'}</span>
            </MovingBorderButton>
          </div>

          {/* Filter Card */}
          <Card className="border-blue-500/25">
            <CardContent className="space-y-3.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <CalendarRange className="h-4 w-4 shrink-0" />
                  <span>Select Report Period</span>
                </div>
                <Badge variant="brand">{range.label}</Badge>
              </div>

              <PillTabs
                layoutId="report-period-tabs"
                value={periodType}
                onChange={setPeriodType}
                items={[
                  { value: 'daily', label: 'Daily' },
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'custom', label: 'Custom' },
                  { value: 'all', label: 'All' }
                ]}
              />

              {periodType === 'daily' && (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-full sm:w-[210px]">
                    <Label>Select Date</Label>
                    <Input
                      type="date"
                      value={dailyDate}
                      onChange={(e) => e.target.value && setDailyDate(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={() => setDailyDate(today())}>
                      Today
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setDailyDate(shiftDays(1))}>
                      Yesterday
                    </Button>
                  </div>
                </div>
              )}

              {periodType === 'monthly' && (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-full sm:w-[210px]">
                    <Label>Select Month</Label>
                    <Input
                      type="month"
                      value={month}
                      onChange={(e) => e.target.value && setMonth(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setMonth(today().slice(0, 7))}
                  >
                    Current Month
                  </Button>
                </div>
              )}

              {periodType === 'custom' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-lg [&>*]:min-w-0">
                    <div>
                      <Label>From Date</Label>
                      <Input
                        type="date"
                        value={fromDate}
                        onChange={(e) => e.target.value && setFromDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>To Date</Label>
                      <Input
                        type="date"
                        value={toDate}
                        onChange={(e) => e.target.value && setToDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={() => applyCustomPreset('7d')}>
                      Last 7 Days
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => applyCustomPreset('month')}>
                      This Month
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => applyCustomPreset('30d')}>
                      Last 30 Days
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => applyCustomPreset('year')}>
                      This Year
                    </Button>
                  </div>
                </div>
              )}

              {periodType === 'all' && (
                <p className="rounded-xl border border-border/80 bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                  Exports complete historical club billing data across all dates ({db.mem.length} members,{' '}
                  {db.ex.length} expenses, {db.tr.length} trainers).
                </p>
              )}
            </CardContent>
          </Card>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-card/70" />
              ))}
            </div>
          ) : (
            <>
              {/* Live Summary Hero + KPI Cards */}
              <SpotlightCard className="border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/[0.06] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                      Period Net Profit / Loss ({range.label})
                    </p>
                    <p
                      className={`mt-1 font-display text-3xl font-extrabold tabular-nums sm:text-4xl ${
                        summary.netProfit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatMoney(summary.netProfit)}
                    </p>
                  </div>
                  <Badge variant={summary.netProfit >= 0 ? 'success' : 'destructive'}>
                    <TrendingUp className="h-3 w-3" />
                    Net Gym Revenue {formatMoney(summary.netGymRevenue)}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <span>Gross Collection</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-0.5 font-mono text-base font-bold text-foreground">
                      {formatMoney(summary.totalCollection)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-primary">
                      <span>PT 50/50 Split</span>
                      <UserCheck className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-0.5 font-mono text-xs font-bold text-foreground sm:text-sm">
                      Gym {formatMoney(summary.ptGymShare)} · PT {formatMoney(summary.ptTrainerShare)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.06] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                      <span>Period Expenses</span>
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-0.5 font-mono text-base font-bold text-foreground">
                      {formatMoney(summary.totalExpenses)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-red-600 dark:text-red-400">
                      <span>All Pending Dues</span>
                      <Wallet className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-0.5 font-mono text-base font-bold text-red-600 dark:text-red-400">
                      {formatMoney(summary.totalPendingDue)}
                    </p>
                  </div>
                </div>
              </SpotlightCard>

              {/* On-Screen Preview Tabs */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
                    <FileSpreadsheet className="h-4 w-4 text-primary" />
                    Report Preview
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    All 5 sheets included when you download .xlsx
                  </span>
                </div>

                <PillTabs
                  layoutId="report-preview-tabs"
                  value={previewTab}
                  onChange={setPreviewTab}
                  items={[
                    { value: 'payments', label: 'Payments', count: summary.paymentsCount },
                    { value: 'expenses', label: 'Expenses', count: summary.expensesCount },
                    { value: 'members', label: 'Members', count: summary.membersCount },
                    { value: 'trainers', label: 'Trainers', count: summary.trainersCount }
                  ]}
                />

                {activeRows.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-xs text-muted-foreground">
                      No {previewTab} records found for {range.label}.
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Showing {pagedRows.length} of {activeRows.length} row(s)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 p-0 pb-3">
                      <div className="overflow-x-auto">
                        {previewTab === 'payments' && (
                          <table className="w-full min-w-[680px] border-collapse text-xs">
                            <thead>
                              <tr className="border-y border-border/80 bg-secondary/50 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                <th className="px-4 py-2.5">Date</th>
                                <th className="px-4 py-2.5">Member</th>
                                <th className="px-4 py-2.5">Package</th>
                                <th className="px-4 py-2.5">Trainer</th>
                                <th className="px-4 py-2.5">Mode</th>
                                <th className="px-4 py-2.5 text-right">Amount</th>
                                <th className="px-4 py-2.5 text-right">Gym / PT</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedRows.map((p) => (
                                <tr key={p.id} className="border-b border-border/50 last:border-b-0">
                                  <td className="px-4 py-2.5 font-mono text-muted-foreground">{formatDate(p.date)}</td>
                                  <td className="px-4 py-2.5 font-semibold">{p.memberName}</td>
                                  <td className="px-4 py-2.5">
                                    <Badge variant={p.isPt ? 'brand' : 'outline'}>
                                      {p.isPt ? 'PT' : 'Gym'} · {formatDuration(p.months, 'short')}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2.5 text-muted-foreground">{p.trainerName}</td>
                                  <td className="px-4 py-2.5">{p.mode}</td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                    {formatMoney(p.amount)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-[11px] text-muted-foreground">
                                    {formatMoney(p.gymShare)} / {formatMoney(p.trainerShare)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}

                        {previewTab === 'expenses' && (
                          <table className="w-full min-w-[540px] border-collapse text-xs">
                            <thead>
                              <tr className="border-y border-border/80 bg-secondary/50 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                <th className="px-4 py-2.5">Date</th>
                                <th className="px-4 py-2.5">Category</th>
                                <th className="px-4 py-2.5">Notes</th>
                                <th className="px-4 py-2.5">Mode</th>
                                <th className="px-4 py-2.5 text-right">Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedRows.map((e) => (
                                <tr key={e.id} className="border-b border-border/50 last:border-b-0">
                                  <td className="px-4 py-2.5 font-mono text-muted-foreground">{formatDate(e.date)}</td>
                                  <td className="px-4 py-2.5 font-semibold">{e.category}</td>
                                  <td className="px-4 py-2.5 text-muted-foreground">{e.note || '—'}</td>
                                  <td className="px-4 py-2.5">{e.mode}</td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-orange-600 dark:text-orange-400">
                                    {formatMoney(e.amount)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}

                        {previewTab === 'members' && (
                          <table className="w-full min-w-[740px] border-collapse text-xs">
                            <thead>
                              <tr className="border-y border-border/80 bg-secondary/50 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                <th className="px-4 py-2.5">Member</th>
                                <th className="px-4 py-2.5">Mobile</th>
                                <th className="px-4 py-2.5">Package</th>
                                <th className="px-4 py-2.5">Validity</th>
                                <th className="px-4 py-2.5 text-right">Fee</th>
                                <th className="px-4 py-2.5 text-right">Paid</th>
                                <th className="px-4 py-2.5 text-right">Due</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedRows.map((m) => (
                                <tr key={m.id} className="border-b border-border/50 last:border-b-0">
                                  <td className="px-4 py-2.5 font-semibold">{m.name}</td>
                                  <td className="px-4 py-2.5 font-mono text-muted-foreground">{m.mob || '—'}</td>
                                  <td className="px-4 py-2.5">
                                    <Badge variant={m.isPt ? 'brand' : 'outline'}>
                                      {m.isPt ? 'PT' : 'Gym'} · {formatDuration(m.months, 'short')}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-2.5 font-mono text-muted-foreground">
                                    {formatDate(m.start)} → {formatDate(m.end)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono">{formatMoney(m.fee)}</td>
                                  <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                    {formatMoney(m.paid)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-red-600 dark:text-red-400">
                                    {formatMoney(m.due)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}

                        {previewTab === 'trainers' && (
                          <table className="w-full min-w-[640px] border-collapse text-xs">
                            <thead>
                              <tr className="border-y border-border/80 bg-secondary/50 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                <th className="px-4 py-2.5">Trainer</th>
                                <th className="px-4 py-2.5 text-right">Base Salary</th>
                                <th className="px-4 py-2.5 text-right">PT Members</th>
                                <th className="px-4 py-2.5 text-right">Period PT</th>
                                <th className="px-4 py-2.5 text-right">Trainer 50%</th>
                                <th className="px-4 py-2.5 text-right">Gym 50%</th>
                                <th className="px-4 py-2.5 text-right">Pending Due</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedRows.map((t) => (
                                <tr key={t.id} className="border-b border-border/50 last:border-b-0">
                                  <td className="px-4 py-2.5 font-semibold">{t.name}</td>
                                  <td className="px-4 py-2.5 text-right font-mono">{formatMoney(t.salary)}</td>
                                  <td className="px-4 py-2.5 text-right font-mono">{t.assignedPtCount}</td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold">
                                    {formatMoney(t.periodPtCollected)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-primary">
                                    {formatMoney(t.trainerShare)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                    {formatMoney(t.gymShare)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-red-600 dark:text-red-400">
                                    {formatMoney(t.pendingDue)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      <div className="px-3">
                        <Pagination
                          page={page}
                          totalItems={activeRows.length}
                          pageSize={PREVIEW_PAGE_SIZE}
                          onPageChange={setPage}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <FloatingDock
        active="reports"
        items={[
          { id: 'home', label: 'Dashboard', icon: LayoutDashboard, href: '/?tab=home' },
          { id: 'mem', label: 'Members', icon: Users, href: '/?tab=mem' },
          { id: 'tr', label: 'Trainers', icon: UserCheck, href: '/?tab=tr' },
          { id: 'ex', label: 'Expenses', icon: Receipt, href: '/?tab=ex' },
          { id: 'reports', label: 'Reports', icon: FileSpreadsheet, href: '/admin/reports' }
        ]}
      />
    </div>
  );
}
