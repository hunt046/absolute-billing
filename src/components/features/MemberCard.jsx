'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cake,
  Calendar,
  Check,
  ChevronDown,
  Dumbbell,
  Edit3,
  FileText,
  Gift,
  IndianRupee,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Trophy,
  UserCheck
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { FeatureGate } from '@/components/ui/feature-gate';
import { formatMemberPackageLabel, getAttendanceStats } from '@/lib/promo-offers';
import {
  daysRemaining,
  formatDate,
  formatMoney,
  getDue,
  getPaid,
  getPtShare
} from '@/lib/utils';

export function MemberCard({
  member,
  club,
  trainerName,
  onPay,
  onRenew,
  onEdit,
  onDelete,
  onReceipt,
  onIncrementSession,
  onOfferCheckIn,
  onSettleCashback,
  canManageCashback = false,
  index = 0
}) {
  const [showHistory, setShowHistory] = useState(false);

  const paid = getPaid(member);
  const due = getDue(member);
  const dLeft = daysRemaining(member.end);
  const fee = Number(member.fee || 0);
  const pct = fee > 0 ? Math.min(100, Math.round((paid / fee) * 100)) : 100;
  const ptPaidSplit = member.type === 'PT' ? getPtShare(paid > 0 ? paid : fee) : null;
  const offerStats = getAttendanceStats(member);
  const bonusMonths =
    member?.offer?.kind === 'bonus_months' ? Number(member?.offer?.bonusMonths || 0) : 0;

  const statusBadge =
    dLeft < 0 ? (
      <Badge variant="destructive">Expired ({Math.abs(dLeft)}d ago)</Badge>
    ) : dLeft <= 7 ? (
      <Badge variant="warning">{dLeft === 0 ? 'Ends Today' : `${dLeft}d Left`}</Badge>
    ) : (
      <Badge variant="success">Active</Badge>
    );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.18) }}
      className="h-full"
    >
      <Card className="flex h-full flex-col overflow-hidden border-border/90 transition-[border-color,box-shadow] hover:border-primary/35 hover:shadow-md">
        <CardContent className="flex flex-1 flex-col p-4">
          {/* Header row */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="truncate text-base font-bold tracking-tight text-foreground">
                  {member.name}
                </h4>
                <Badge variant={member.type === 'PT' ? 'brand' : 'outline'}>
                  {member.type === 'PT' ? <UserCheck className="h-3 w-3" /> : <Dumbbell className="h-3 w-3" />}
                  {member.type} · {formatMemberPackageLabel(member, 'short')}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                {member.mob && (
                  <a href={`tel:${member.mob}`} className="inline-flex items-center gap-1 hover:text-primary">
                    <Phone className="h-3 w-3" />
                    {member.mob}
                  </a>
                )}
                {member.type === 'PT' && (
                  <span className="font-semibold text-primary">
                    Trainer: {trainerName || 'Not Assigned'}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0">{statusBadge}</div>
          </div>

          {/* Dates & PT Sessions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                {formatDate(member.start)} →{' '}
                <b className={dLeft < 0 ? 'text-red-500' : 'text-foreground'}>{formatDate(member.end)}</b>
              </span>
            </span>

            {member.type === 'PT' && Number(member.sessionsTotal) > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-foreground">
                  Sessions: {member.sessionsDone || 0}/{member.sessionsTotal}
                </span>
                {(member.sessionsDone || 0) < Number(member.sessionsTotal) && onIncrementSession && (
                  <button
                    type="button"
                    onClick={() => onIncrementSession(member)}
                    className="inline-flex items-center gap-0.5 rounded-lg bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary hover:bg-primary/25 active:scale-95"
                  >
                    <Plus className="h-3 w-3" /> 1
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Optional Personal Details (DOB / Emergency / Address) */}
          {(member.dob || member.emergencyContact || member.address) && (
            <div className="mt-2.5 space-y-1 rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-[11px] text-muted-foreground">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {member.dob && (
                  <span className="inline-flex items-center gap-1">
                    <Cake className="h-3 w-3 shrink-0 text-primary" />
                    DOB: <b className="font-mono text-foreground">{formatDate(member.dob)}</b>
                  </span>
                )}
                {member.emergencyContact && (
                  <span className="inline-flex items-center gap-1">
                    <PhoneCall className="h-3 w-3 shrink-0 text-red-500" />
                    Emergency: <b className="text-foreground">{member.emergencyContact}</b>
                  </span>
                )}
              </div>
              {member.address && (
                <p className="flex items-start gap-1 text-muted-foreground">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                  <span className="break-words">{member.address}</span>
                </p>
              )}
            </div>
          )}

          {/* Optional Promotional Offer Tracker (Modular Feature Gate: promoOffers) */}
          {member?.offer && (
            <FeatureGate club={club} feature="promoOffers">
              {bonusMonths > 0 && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.08] px-3 py-2 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                    <Gift className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{member.offer.title}</span>
                  </span>
                  <Badge variant="brand" className="shrink-0">
                    +{bonusMonths}M Free
                  </Badge>
                </div>
              )}

              {offerStats && (
                <div className="mt-2.5 space-y-2 rounded-xl border border-blue-500/25 bg-blue-500/[0.06] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-bold text-foreground">
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span className="truncate">{member.offer.title}</span>
                    </span>
                    <Badge
                      variant={
                        offerStats.paid ? 'success' : offerStats.eligible ? 'warning' : 'brand'
                      }
                      className="shrink-0 font-mono"
                    >
                      {offerStats.paid
                        ? `Paid ${formatMoney(offerStats.reward)}`
                        : offerStats.eligible
                          ? `Eligible ${formatMoney(offerStats.reward)}`
                          : `${offerStats.done}/${offerStats.target}d`}
                    </Badge>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        offerStats.eligible ? 'bg-emerald-500' : 'bg-primary'
                      }`}
                      style={{ width: `${offerStats.pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {offerStats.paid
                        ? `Cashback settled (${formatDate(offerStats.paidDate)})`
                        : offerStats.eligible
                          ? `Target achieved! ${formatMoney(offerStats.reward)} ready.`
                          : `${offerStats.remaining} more days for ${formatMoney(offerStats.reward)}`}
                    </span>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {!offerStats.paid && onOfferCheckIn && (
                        offerStats.checkedInToday ? (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              <Check className="h-3 w-3" /> Today Done
                            </span>
                            <button
                              type="button"
                              onClick={() => onOfferCheckIn(member, 'undo-checkin')}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                              title="Undo today's check-in"
                            >
                              <RotateCcw className="h-3 w-3" /> Undo
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOfferCheckIn(member, 'checkin')}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-primary-foreground shadow-sm hover:bg-primary/90 active:scale-95"
                          >
                            <Plus className="h-3 w-3" /> 1 Day Check-In
                          </button>
                        )
                      )}

                      {!offerStats.paid && offerStats.eligible && canManageCashback && onSettleCashback && (
                        <button
                          type="button"
                          onClick={() => onSettleCashback(member)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95"
                        >
                          <IndianRupee className="h-3 w-3" /> Pay Cashback
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </FeatureGate>
          )}

          {/* Fee progress */}
          <div className="mt-3">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 text-xs">
              <span className="text-muted-foreground">
                Fee <b className="font-mono text-foreground">{formatMoney(fee)}</b> · Paid{' '}
                <b className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(paid)}</b>
              </span>
              <span
                className={`font-mono font-bold ${
                  due > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {due > 0 ? `Due ${formatMoney(due)}` : 'Paid in Full'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  due > 0 ? 'bg-primary' : 'bg-emerald-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {ptPaidSplit && (
              <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                PT 50/50 ({paid > 0 ? 'Paid' : 'Fee'}): Gym{' '}
                <b className="font-mono text-foreground">{formatMoney(ptPaidSplit.gym)}</b> · Trainer{' '}
                <b className="font-mono text-primary">{formatMoney(ptPaidSplit.trainer)}</b>
              </p>
            )}
          </div>

          {/* Payment history toggle */}
          {member.pays?.length > 0 && (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => setShowHistory((s) => !s)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showHistory ? 'rotate-180' : ''}`} />
                Payment history ({member.pays.length})
              </button>
              {showHistory && (
                <div className="mt-1.5 space-y-1 rounded-xl border border-border/70 bg-background/60 p-2.5">
                  {member.pays.map((p, idx) => (
                    <div key={p.id || idx} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {formatDate(p.d)} · {p.mode}
                      </span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(p.a)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Symmetric Responsive Action Grid pinned to bottom */}
          <div className="mt-auto space-y-2 border-t border-border/70 pt-3">
            <div className={`grid gap-2 ${due > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {due > 0 && (
                <Button size="sm" className="w-full" onClick={() => onPay(member)}>
                  <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                  Collect Fee
                </Button>
              )}
              <Button
                size="sm"
                variant="whatsapp"
                className="w-full"
                onClick={() => onReceipt?.(member)}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span>{due > 0 ? 'Bill / Print' : 'Bill / WhatsApp'}</span>
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button size="sm" variant="secondary" className="w-full" onClick={() => onRenew(member)}>
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                Renew
              </Button>
              <Button size="sm" variant="outline" className="w-full" onClick={() => onEdit(member)}>
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                Edit
              </Button>
              <ConfirmDeleteButton className="w-full" onConfirm={() => onDelete(member.id)} label="Delete" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
