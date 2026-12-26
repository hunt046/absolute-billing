'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  Dumbbell,
  Edit3,
  IndianRupee,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  UserCheck
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import {
  buildWhatsAppUrl,
  daysRemaining,
  formatDate,
  formatMoney,
  getDue,
  getPaid
} from '@/lib/utils';

export function MemberCard({
  member,
  trainerName,
  onPay,
  onRenew,
  onEdit,
  onDelete,
  onIncrementSession,
  index = 0
}) {
  const [showHistory, setShowHistory] = useState(false);

  const paid = getPaid(member);
  const due = getDue(member);
  const dLeft = daysRemaining(member.end);
  const fee = Number(member.fee || 0);
  const pct = fee > 0 ? Math.min(100, Math.round((paid / fee) * 100)) : 100;
  const waUrl = buildWhatsAppUrl(member, trainerName);

  const statusBadge =
    dLeft < 0 ? (
      <Badge variant="destructive">संपले ({Math.abs(dLeft)}d ago)</Badge>
    ) : dLeft <= 7 ? (
      <Badge variant="warning">{dLeft === 0 ? 'आज शेवटचा दिवस' : `${dLeft} दिवस बाकी`}</Badge>
    ) : (
      <Badge variant="success">Active</Badge>
    );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.2) }}
    >
      <Card className="overflow-hidden border-border/80 transition-shadow hover:shadow-md">
        <CardContent className="p-4">
          {/* Header row */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="truncate text-base font-bold tracking-tight text-foreground">
                  {member.name}
                </h4>
                <Badge variant={member.type === 'PT' ? 'gold' : 'outline'}>
                  {member.type === 'PT' ? <UserCheck className="h-3 w-3" /> : <Dumbbell className="h-3 w-3" />}
                  {member.type} · {member.months}M
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                {member.mob && (
                  <a href={`tel:${member.mob}`} className="inline-flex items-center gap-1 hover:text-foreground">
                    <Phone className="h-3 w-3" />
                    {member.mob}
                  </a>
                )}
                {member.type === 'PT' && trainerName && (
                  <span className="text-amber-500 dark:text-amber-300 font-medium">
                    Trainer: {trainerName}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0">{statusBadge}</div>
          </div>

          {/* Dates & PT Sessions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              {formatDate(member.start)} →{' '}
              <b className={dLeft < 0 ? 'text-red-500' : 'text-foreground'}>{formatDate(member.end)}</b>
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
                    className="inline-flex items-center gap-0.5 rounded-lg bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300 hover:bg-primary/30"
                  >
                    <Plus className="h-3 w-3" /> 1
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Fee progress */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                फी <b className="font-mono text-foreground">{formatMoney(fee)}</b> · जमा{' '}
                <b className="font-mono text-emerald-500">{formatMoney(paid)}</b>
              </span>
              <span className={`font-mono font-bold ${due > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                {due > 0 ? `बाकी ${formatMoney(due)}` : 'पूर्ण जमा'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  due > 0 ? 'bg-amber-400' : 'bg-emerald-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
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
                <div className="mt-1.5 space-y-1 rounded-xl border border-border/60 bg-background/50 p-2">
                  {member.pays.map((p, idx) => (
                    <div key={p.id || idx} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {formatDate(p.d)} · {p.mode}
                      </span>
                      <span className="font-mono font-semibold text-emerald-500">{formatMoney(p.a)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action bar */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
            {due > 0 && (
              <Button size="sm" onClick={() => onPay(member)}>
                <IndianRupee className="h-3.5 w-3.5" />
                पैसे जमा
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => onRenew(member)}>
              <RefreshCw className="h-3.5 w-3.5" />
              Renew
            </Button>
            <Button size="sm" variant="outline" onClick={() => onEdit(member)}>
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </Button>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-600 transition-colors hover:bg-emerald-500 hover:text-white dark:text-emerald-400"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
            <div className="ml-auto">
              <ConfirmDeleteButton onConfirm={() => onDelete(member.id)} label="Delete" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
