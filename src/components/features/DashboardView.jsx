'use client';

import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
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
import { MemberCard } from './MemberCard';
import { daysRemaining, formatMoney, getDue, getPtShare, today } from '@/lib/utils';

export function DashboardView({
  db,
  month,
  onMonthChange,
  onNewMember,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession
}) {
  const monthPayments = db.mem.flatMap((m) =>
    (m.pays || []).filter((p) => p.d?.startsWith(month)).map((p) => ({ ...p, memberType: m.type }))
  );
  const monthExpenses = db.ex.filter((e) => e.d?.startsWith(month));

  const income = monthPayments.reduce((s, p) => s + Number(p.a || 0), 0);
  const gymIncome = monthPayments
    .filter((p) => p.memberType === 'Gym')
    .reduce((s, p) => s + Number(p.a || 0), 0);
  const ptIncome = monthPayments
    .filter((p) => p.memberType === 'PT')
    .reduce((s, p) => s + Number(p.a || 0), 0);
  const ptSplit = getPtShare(ptIncome);
  const gymRevenue = gymIncome + ptSplit.gym;
  const expenses = monthExpenses.reduce((s, e) => s + Number(e.a || 0), 0);
  const profit = gymRevenue - expenses;
  const totalPending = db.mem.reduce((s, m) => s + getDue(m), 0);
  const activeCount = db.mem.filter((m) => m.start <= today() && m.end >= today()).length;

  const gymPct = income > 0 ? Math.round((gymIncome / income) * 100) : 50;
  const ptGymPct = income > 0 ? Math.round((ptSplit.gym / income) * 100) : 25;

  const expiringSoon = db.mem.filter((x) => {
    const d = daysRemaining(x.end);
    const hasRenewed = db.mem.some(
      (y) => y.id !== x.id && y.name === x.name && y.mob === x.mob && y.type === x.type && y.end > x.end
    );
    return d <= 7 && d >= -30 && !hasRenewed;
  });

  const pendingMembers = db.mem.filter((m) => getDue(m) > 0).slice(0, 5);
  const trainerName = (id) => db.tr.find((t) => t.id === id)?.name || '';

  return (
    <div className="space-y-4">
      {/* Month Bar & Quick CTA */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5">
        <Input
          type="month"
          value={month}
          onChange={(e) => e.target.value && onMonthChange(e.target.value)}
          aria-label="Select month"
          className="h-10 rounded-xl bg-card font-mono text-xs"
        />
        <MovingBorderButton onClick={onNewMember}>
          <Plus className="h-4 w-4 shrink-0" />
          <span>नवीन Member</span>
        </MovingBorderButton>
      </div>

      {/* Hero Spotlight Financial Card */}
      <SpotlightCard className="border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/[0.07] p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              महिना निव्वळ शिल्लक (Profit / Loss)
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
            {profit >= 0 ? 'नफा' : 'तोटा'}
          </Badge>
        </div>

        {/* Gym vs PT 50/50 collection split */}
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
            <span className="text-muted-foreground">
              Gym (100%): <b className="font-mono text-foreground">{formatMoney(gymIncome)}</b>
            </span>
            <span className="text-muted-foreground">
              PT Gym (50%): <b className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(ptSplit.gym)}</b>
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
        </div>
      </SpotlightCard>

      {/* Responsive KPI Grid: 2 cols on mobile (5th full-width), 5 cols on desktop */}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5 md:gap-3">
        <Card className="border-emerald-500/25 bg-emerald-500/[0.05]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-emerald-600 dark:text-emerald-400">
              <span className="truncate text-xs font-semibold">एकूण जमा</span>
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
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-500/25 bg-orange-500/[0.05]">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-1 text-orange-600 dark:text-orange-400">
              <span className="truncate text-xs font-semibold">एकूण खर्च</span>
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
              <span className="truncate text-xs font-semibold">एकूण बाकी</span>
              <Wallet className="h-4 w-4 shrink-0" />
            </div>
            <div className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
              <NumberTicker value={totalPending} />
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2 border-blue-500/25 bg-blue-500/[0.06] md:col-span-1">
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
      </div>

      {/* Responsive Pending & Expiring Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Pending Dues Quick Collect */}
        {pendingMembers.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
                <AlertCircle className="h-4 w-4 text-red-500" />
                तात्काळ येणे बाकी
              </h2>
              <span className="text-xs text-muted-foreground">{pendingMembers.length} shown</span>
            </div>
            <div className="space-y-2">
              {pendingMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-border/90 bg-card/90 px-3.5 py-2.5 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.type} · बाकी{' '}
                      <b className="font-mono text-red-600 dark:text-red-400">{formatMoney(getDue(m))}</b>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPay(m)}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm active:scale-95"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    जमा
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Expiring / Expired Packages */}
        <section className={`space-y-2.5 ${pendingMembers.length === 0 ? 'lg:col-span-2' : ''}`}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
              <CalendarClock className="h-4 w-4 text-primary" />
              संपणारे / संपलेले Packages
            </h2>
            <Badge variant={expiringSoon.length ? 'brand' : 'outline'}>{expiringSoon.length}</Badge>
          </div>

          {expiringSoon.length === 0 ? (
            <Card>
              <CardContent className="p-5 text-center text-xs text-muted-foreground">
                सध्या पुढील ७ दिवसांत कोणाचाही package संपत नाही.
              </CardContent>
            </Card>
          ) : (
            <div className={`grid grid-cols-1 gap-2.5 ${pendingMembers.length === 0 ? 'md:grid-cols-2' : ''}`}>
              {expiringSoon.map((m, idx) => (
                <MemberCard
                  key={m.id}
                  member={m}
                  trainerName={trainerName(m.tr)}
                  onPay={onPay}
                  onRenew={onRenew}
                  onEdit={onEdit}
                  onDelete={onDeleteMember}
                  onReceipt={onReceipt}
                  onIncrementSession={onIncrementSession}
                  index={idx}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
