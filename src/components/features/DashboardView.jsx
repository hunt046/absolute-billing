'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  IndianRupee,
  Plus,
  TrendingUp,
  UserCheck,
  Users,
  Wallet
} from 'lucide-react';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { NumberTicker } from '@/components/aceternity/number-ticker';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { MemberCard } from './MemberCard';
import {
  daysRemaining,
  formatMoney,
  getDue,
  getPaid,
  getPtShare,
  isOneDayPass,
  isPtMember,
  matchesMonth,
  today
} from '@/lib/utils';

const PENDING_PAGE_SIZE = 5;
const EXPIRING_PAGE_SIZE = 6;

export function DashboardView({
  db,
  club,
  canManageCashback = false,
  month,
  onMonthChange,
  onNewMember,
  onOpenInquiries,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession,
  onOfferCheckIn,
  onSettleCashback
}) {
  const [pendingPage, setPendingPage] = useState(1);
  const [expiringPage, setExpiringPage] = useState(1);

  const monthPayments = db.mem.flatMap((m) =>
    (m.pays || [])
      .filter((p) => matchesMonth(p.d, month))
      .map((p) => ({ ...p, isPt: isPtMember(m) }))
  );
  const monthExpenses = db.ex.filter((e) => matchesMonth(e.d, month));

  const income = monthPayments.reduce((s, p) => s + Number(p.a || 0), 0);
  const gymIncome = monthPayments
    .filter((p) => !p.isPt)
    .reduce((s, p) => s + Number(p.a || 0), 0);
  const ptIncome = monthPayments
    .filter((p) => p.isPt)
    .reduce((s, p) => s + Number(p.a || 0), 0);
  const ptSplit = getPtShare(ptIncome);
  const ptMembers = db.mem.filter(isPtMember);
  const ptPaidAllTime = ptMembers.reduce((s, m) => s + getPaid(m), 0);
  const ptPending = ptMembers.reduce((s, m) => s + getDue(m), 0);
  const ptPendingSplit = getPtShare(ptPending);
  const gymRevenue = gymIncome + ptSplit.gym;
  const expenses = monthExpenses.reduce((s, e) => s + Number(e.a || 0), 0);
  const profit = gymRevenue - expenses;
  const totalPending = db.mem.reduce((s, m) => s + getDue(m), 0);
  const activeCount = db.mem.filter((m) => m.start <= today() && m.end >= today()).length;
  const openInquiries = (db.inq || []).filter((q) => (q.status || 'open') === 'open');
  const dueInquiriesCount = openInquiries.filter(
    (q) => q.expectedStartDate && q.expectedStartDate <= today()
  ).length;

  const gymPct = income > 0 ? Math.round((gymIncome / income) * 100) : 50;
  const ptGymPct = income > 0 ? Math.round((ptSplit.gym / income) * 100) : 25;

  const expiringSoon = db.mem.filter((x) => {
    if (isOneDayPass(x)) return false;
    const d = daysRemaining(x.end);
    const hasRenewed = db.mem.some(
      (y) => y.id !== x.id && y.name === x.name && y.mob === x.mob && y.type === x.type && y.end > x.end
    );
    return d <= 7 && d >= -30 && !hasRenewed;
  });

  const pendingMembers = db.mem.filter((m) => getDue(m) > 0);
  const trainerName = (id) => db.tr.find((t) => t.id === id)?.name || '';

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(pendingMembers.length / PENDING_PAGE_SIZE));
    if (pendingPage > maxP) setPendingPage(maxP);
  }, [pendingMembers.length, pendingPage]);

  useEffect(() => {
    const maxE = Math.max(1, Math.ceil(expiringSoon.length / EXPIRING_PAGE_SIZE));
    if (expiringPage > maxE) setExpiringPage(maxE);
  }, [expiringSoon.length, expiringPage]);

  const pagedPending = pendingMembers.slice(
    (pendingPage - 1) * PENDING_PAGE_SIZE,
    pendingPage * PENDING_PAGE_SIZE
  );
  const pagedExpiring = expiringSoon.slice(
    (expiringPage - 1) * EXPIRING_PAGE_SIZE,
    expiringPage * EXPIRING_PAGE_SIZE
  );

  return (
    <div className="space-y-4">
      {/* Month Bar & Quick CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Input
          type="month"
          value={month}
          onChange={(e) => e.target.value && onMonthChange(e.target.value)}
          aria-label="Select month"
          className="h-10 w-[172px] max-w-full shrink-0 rounded-xl bg-card px-2.5 font-mono text-xs sm:w-[190px]"
        />
        <MovingBorderButton onClick={onNewMember} className="h-10 px-3 text-xs sm:px-3.5 sm:text-sm">
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Member</span>
        </MovingBorderButton>
      </div>

      {/* Hero Spotlight Financial Card */}
      <SpotlightCard className="border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/[0.07] p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Monthly Net Balance (Profit / Loss)
            </p>
            <div
              className={`mt-1 font-display text-4xl font-extrabold tracking-tight tabular-nums ${
                profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {profit < 0 ? '-' : ''}
              <NumberTicker value={Math.abs(profit)} />
            </div>
          </div>
          <Badge variant={profit >= 0 ? 'success' : 'destructive'}>
            <TrendingUp className="h-3 w-3" />
            {profit >= 0 ? 'Profit' : 'Loss'}
          </Badge>
        </div>

        {/* Gym vs PT 50/50 collection split */}
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
            <span className="text-muted-foreground">
              Gym (100%): <b className="font-mono text-foreground">{formatMoney(gymIncome)}</b>
            </span>
            <span className="text-muted-foreground">
              PT Gym (50%):{' '}
              <b className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(ptSplit.gym)}</b>
            </span>
            <span className="text-muted-foreground">
              PT Trainer (50%): <b className="font-mono text-primary">{formatMoney(ptSplit.trainer)}</b>
            </span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-primary transition-all duration-500" style={{ width: `${gymPct}%` }} />
            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${ptGymPct}%` }} />
            <div className="h-full flex-1 bg-sky-400" />
          </div>
          {(ptPending > 0 || (ptIncome === 0 && ptPaidAllTime > 0)) && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-0.5 text-[11px] text-muted-foreground">
              {ptPending > 0 && (
                <span>
                  PT Pending Due: <b className="font-mono text-amber-600 dark:text-amber-400">{formatMoney(ptPending)}</b>{' '}
                  (On collection: Gym <b className="font-mono text-foreground">{formatMoney(ptPendingSplit.gym)}</b> ·
                  Trainer <b className="font-mono text-primary">{formatMoney(ptPendingSplit.trainer)}</b>)
                </span>
              )}
              {ptIncome === 0 && ptPaidAllTime > 0 && (
                <span>
                  All-Time PT Paid: <b className="font-mono text-foreground">{formatMoney(ptPaidAllTime)}</b>
                </span>
              )}
            </div>
          )}
        </div>
      </SpotlightCard>

      {/* Responsive KPI Grid: 2x3 on mobile, 3x2 on tablet, 6 cols on desktop */}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6 md:gap-3">
        <Card className="border-emerald-500/25 bg-emerald-500/[0.05]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-emerald-600 dark:text-emerald-400">
              <span className="truncate text-xs font-semibold">Total Collection</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-foreground">
              <NumberTicker value={income} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-sky-500/25 bg-sky-500/[0.06]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-sky-600 dark:text-sky-400">
              <span className="truncate text-xs font-semibold">PT Collection</span>
              <UserCheck className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-foreground">
              <NumberTicker value={ptIncome} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-semibold text-muted-foreground">
              <span>
                Gym: <b className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(ptSplit.gym)}</b>
              </span>
              <span>·</span>
              <span>
                PT: <b className="font-mono text-primary">{formatMoney(ptSplit.trainer)}</b>
              </span>
              {ptPending > 0 && (
                <>
                  <span>·</span>
                  <span>
                    Due: <b className="font-mono text-amber-600 dark:text-amber-400">{formatMoney(ptPending)}</b>
                  </span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-500/25 bg-orange-500/[0.05]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-orange-600 dark:text-orange-400">
              <span className="truncate text-xs font-semibold">Total Expenses</span>
              <ArrowDownRight className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-foreground">
              <NumberTicker value={expenses} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-500/25 bg-red-500/[0.05]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-red-600 dark:text-red-400">
              <span className="truncate text-xs font-semibold">Pending Dues</span>
              <Wallet className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
              <NumberTicker value={totalPending} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-500/25 bg-blue-500/[0.06]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-primary">
              <span className="truncate text-xs font-semibold">Active Members</span>
              <Users className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-foreground">
              <NumberTicker value={activeCount} prefix="" />
            </div>
          </CardContent>
        </Card>

        <button
          type="button"
          onClick={onOpenInquiries}
          className="group w-full rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.07] text-left shadow-sm transition-all hover:border-indigo-500/60 hover:shadow-md active:scale-[0.98]"
        >
          <div className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-indigo-600 dark:text-indigo-400">
              <span className="truncate text-xs font-semibold">Total Inquiries</span>
              <ClipboardList className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-foreground">
              <NumberTicker value={openInquiries.length} prefix="" />
            </div>
            <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              <span className="truncate">
                {dueInquiriesCount > 0 ? `${dueInquiriesCount} due/today` : 'View & Convert'}
              </span>
              <ChevronRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </div>
          </div>
        </button>
      </div>

      {/* Responsive Pending & Expiring Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Pending Dues Quick Collect */}
        {pendingMembers.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
                <AlertCircle className="h-4 w-4 text-red-500" />
                Pending Dues
              </h2>
              <Badge variant="destructive">{pendingMembers.length}</Badge>
            </div>
            <div className="space-y-2">
              {pagedPending.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-border/90 bg-card/90 px-3.5 py-2.5 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.type} · Due{' '}
                      <b className="font-mono text-red-600 dark:text-red-400">{formatMoney(getDue(m))}</b>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPay(m)}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm active:scale-95"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Collect
                  </button>
                </div>
              ))}
            </div>
            <Pagination
              page={pendingPage}
              totalItems={pendingMembers.length}
              pageSize={PENDING_PAGE_SIZE}
              onPageChange={setPendingPage}
            />
          </section>
        )}

        {/* Expiring / Expired Packages */}
        <section className={`space-y-2.5 ${pendingMembers.length === 0 ? 'lg:col-span-2' : ''}`}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
              <CalendarClock className="h-4 w-4 text-primary" />
              Expiring / Expired Packages
            </h2>
            <Badge variant={expiringSoon.length ? 'brand' : 'outline'}>{expiringSoon.length}</Badge>
          </div>

          {expiringSoon.length === 0 ? (
            <Card>
              <CardContent className="p-5 text-center text-xs text-muted-foreground">
                No packages expiring within the next 7 days.
              </CardContent>
            </Card>
          ) : (
            <>
              <div className={`grid grid-cols-1 gap-2.5 ${pendingMembers.length === 0 ? 'md:grid-cols-2' : ''}`}>
                {pagedExpiring.map((m, idx) => (
                  <MemberCard
                    key={m.id}
                    member={m}
                    club={club}
                    trainerName={trainerName(m.tr)}
                    onPay={onPay}
                    onRenew={onRenew}
                    onEdit={onEdit}
                    onDelete={onDeleteMember}
                    onReceipt={onReceipt}
                    onIncrementSession={onIncrementSession}
                    onOfferCheckIn={onOfferCheckIn}
                    onSettleCashback={onSettleCashback}
                    canManageCashback={canManageCashback}
                    index={idx}
                  />
                ))}
              </div>
              <Pagination
                page={expiringPage}
                totalItems={expiringSoon.length}
                pageSize={EXPIRING_PAGE_SIZE}
                onPageChange={setExpiringPage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
