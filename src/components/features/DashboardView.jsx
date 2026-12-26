'use client';

import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  IndianRupee,
  Plus,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { NumberTicker } from '@/components/aceternity/number-ticker';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { MemberCard } from './MemberCard';
import { daysRemaining, formatMoney, getDue } from '@/lib/utils';

export function DashboardView({
  db,
  month,
  onMonthChange,
  onNewMember,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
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
  const expenses = monthExpenses.reduce((s, e) => s + Number(e.a || 0), 0);
  const profit = income - expenses;
  const totalPending = db.mem.reduce((s, m) => s + getDue(m), 0);

  const gymPct = income > 0 ? Math.round((gymIncome / income) * 100) : 50;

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
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <Input
            type="month"
            value={month}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            aria-label="Select month"
            className="h-10 rounded-xl bg-card/80 font-mono text-xs"
          />
        </div>
        <MovingBorderButton onClick={onNewMember}>
          <Plus className="h-4 w-4" />
          नवीन Member
        </MovingBorderButton>
      </div>

      {/* Hero Spotlight Financial Card */}
      <SpotlightCard className="border-amber-400/20 bg-gradient-to-br from-card via-card to-amber-500/5 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              महिना निव्वळ शिल्लक (Profit / Loss)
            </p>
            <div
              className={`mt-1 font-display text-4xl font-extrabold tracking-tight ${
                profit >= 0 ? 'text-emerald-500' : 'text-red-500'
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

        {/* Gym vs PT collection split */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">
              Gym: <b className="font-mono text-foreground">{formatMoney(gymIncome)}</b>
            </span>
            <span className="text-muted-foreground">
              PT: <b className="font-mono text-amber-500">{formatMoney(ptIncome)}</b>
            </span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${gymPct}%` }} />
            <div className="h-full flex-1 bg-amber-400" />
          </div>
        </div>
      </SpotlightCard>

      {/* Bento KPI Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="p-3">
            <div className="flex items-center justify-between text-emerald-500">
              <span className="text-[11px] font-semibold">जमा</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
            <div className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
              <NumberTicker value={income} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-500/20 bg-orange-500/5">
          <CardContent className="p-3">
            <div className="flex items-center justify-between text-orange-500">
              <span className="text-[11px] font-semibold">खर्च</span>
              <ArrowDownRight className="h-3.5 w-3.5" />
            </div>
            <div className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
              <NumberTicker value={expenses} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-3">
            <div className="flex items-center justify-between text-red-500">
              <span className="text-[11px] font-semibold">बाकी</span>
              <Wallet className="h-3.5 w-3.5" />
            </div>
            <div className="mt-1 font-display text-xl font-bold tabular-nums text-red-500">
              <NumberTicker value={totalPending} />
            </div>
          </CardContent>
        </Card>
      </div>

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
                className="flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/80 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.type} · बाकी <b className="font-mono text-red-500">{formatMoney(getDue(m))}</b>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPay(m)}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground active:scale-95"
                >
                  <IndianRupee className="h-3 w-3" />
                  जमा
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Expiring / Expired Packages */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide">
            <CalendarClock className="h-4 w-4 text-amber-400" />
            संपणारे / संपलेले Packages
          </h2>
          <Badge variant={expiringSoon.length ? 'warning' : 'outline'}>{expiringSoon.length}</Badge>
        </div>

        {expiringSoon.length === 0 ? (
          <Card>
            <CardContent className="p-5 text-center text-xs text-muted-foreground">
              सध्या पुढील ७ दिवसांत कोणाचाही package संपत नाही.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {expiringSoon.map((m, idx) => (
              <MemberCard
                key={m.id}
                member={m}
                trainerName={trainerName(m.tr)}
                onPay={onPay}
                onRenew={onRenew}
                onEdit={onEdit}
                onDelete={onDeleteMember}
                onIncrementSession={onIncrementSession}
                index={idx}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
