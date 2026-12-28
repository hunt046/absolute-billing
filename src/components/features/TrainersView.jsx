'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, Phone, Plus, UserCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { MemberCard } from './MemberCard';
import { formatMoney, getDue, getPaid, getPtShare, isPtMember } from '@/lib/utils';

const TRAINERS_PAGE_SIZE = 6;
const PT_ROSTER_PAGE_SIZE = 4;

function TrainerItem({
  trainer,
  ptMembers,
  club,
  canManageCashback = false,
  onDeleteTrainer,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession,
  onOfferCheckIn,
  onSettleCashback
}) {
  const [expanded, setExpanded] = useState(ptMembers.length <= 3);
  const [rosterPage, setRosterPage] = useState(1);

  const ptPaid = ptMembers.reduce((s, m) => s + getPaid(m), 0);
  const ptDue = ptMembers.reduce((s, m) => s + getDue(m), 0);
  const ptSplit = getPtShare(ptPaid);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(ptMembers.length / PT_ROSTER_PAGE_SIZE));
    if (rosterPage > maxP) setRosterPage(maxP);
  }, [ptMembers.length, rosterPage]);

  const pagedPt = ptMembers.slice(
    (rosterPage - 1) * PT_ROSTER_PAGE_SIZE,
    rosterPage * PT_ROSTER_PAGE_SIZE
  );

  return (
    <div className="space-y-2.5">
      <Card className="border-blue-500/25">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
                <span className="truncate">{trainer.name}</span>
                <Badge variant="brand">
                  <Users className="h-3 w-3" /> {ptMembers.length} PT
                </Badge>
              </CardTitle>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {trainer.mob && (
                  <a href={`tel:${trainer.mob}`} className="inline-flex items-center gap-1 hover:text-primary">
                    <Phone className="h-3 w-3" />
                    {trainer.mob}
                  </a>
                )}
                <span>
                  Base Salary: <b className="font-mono text-foreground">{formatMoney(trainer.sal)}</b>
                </span>
              </div>
            </div>
            <ConfirmDeleteButton className="shrink-0" onConfirm={() => onDeleteTrainer(trainer.id)} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-blue-500/10 px-3 py-2">
              <span className="text-[11px] text-muted-foreground">Trainer Share (50%)</span>
              <p className="font-mono text-sm font-bold text-primary">{formatMoney(ptSplit.trainer)}</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 px-3 py-2">
              <span className="text-[11px] text-muted-foreground">Gym Share (50%)</span>
              <p className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {formatMoney(ptSplit.gym)}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/70 px-3 py-2">
              <span className="text-[11px] text-muted-foreground">Total PT Collected</span>
              <p className="font-mono text-sm font-bold text-foreground">{formatMoney(ptPaid)}</p>
            </div>
            <div className="rounded-xl bg-red-500/10 px-3 py-2">
              <span className="text-[11px] text-muted-foreground">PT Pending Due</span>
              <p className="font-mono text-sm font-bold text-red-600 dark:text-red-400">
                {formatMoney(ptDue)}
              </p>
            </div>
          </div>

          {ptMembers.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
              {expanded ? 'Hide Assigned Members' : `View Assigned Members (${ptMembers.length})`}
            </button>
          )}
        </CardContent>
      </Card>

      {expanded && ptMembers.length > 0 && (
        <div className="space-y-3 border-l-2 border-primary/35 pl-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pagedPt.map((m, idx) => (
              <MemberCard
                key={m.id}
                member={m}
                club={club}
                trainerName={trainer.name}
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
            page={rosterPage}
            totalItems={ptMembers.length}
            pageSize={PT_ROSTER_PAGE_SIZE}
            onPageChange={setRosterPage}
          />
        </div>
      )}
    </div>
  );
}

export function TrainersView({
  trainers,
  members,
  club,
  canManageCashback = false,
  onCreateTrainer,
  onDeleteTrainer,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession,
  onOfferCheckIn,
  onSettleCashback
}) {
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ name: '', mob: '', sal: '' });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(trainers.length / TRAINERS_PAGE_SIZE));
    if (page > maxP) setPage(maxP);
  }, [trainers.length, page]);

  const pagedTrainers = trainers.slice(
    (page - 1) * TRAINERS_PAGE_SIZE,
    page * TRAINERS_PAGE_SIZE
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onCreateTrainer({
        name: form.name.trim(),
        mob: form.mob.trim(),
        sal: Number(form.sal || 0)
      });
      setForm({ name: '', mob: '', sal: '' });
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
            Trainers & PT
          </h2>
          <p className="text-xs text-muted-foreground">Total {trainers.length} trainers</p>
        </div>
        <Button className="shrink-0" onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4 shrink-0" />
          Add Trainer
        </Button>
      </div>

      {trainers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <UserCheck className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">No trainers added yet</p>
            <p className="text-xs text-muted-foreground">
              Add a trainer to assign Personal Training packages and track 50/50 splits.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="space-y-5">
            {pagedTrainers.map((t) => (
              <TrainerItem
                key={t.id}
                trainer={t}
                club={club}
                canManageCashback={canManageCashback}
                ptMembers={members.filter((m) => isPtMember(m) && m.tr === t.id)}
                onDeleteTrainer={onDeleteTrainer}
                onPay={onPay}
                onRenew={onRenew}
                onEdit={onEdit}
                onDeleteMember={onDeleteMember}
                onReceipt={onReceipt}
                onIncrementSession={onIncrementSession}
                onOfferCheckIn={onOfferCheckIn}
                onSettleCashback={onSettleCashback}
              />
            ))}
          </div>
          <Pagination
            page={page}
            totalItems={trainers.length}
            pageSize={TRAINERS_PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <Sheet open={openAdd} onClose={() => setOpenAdd(false)} title="Add New Trainer">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label>Trainer Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Akash Shinde"
              required
            />
          </div>
          <div>
            <Label>Mobile</Label>
            <Input
              type="tel"
              value={form.mob}
              onChange={(e) => setForm({ ...form, mob: e.target.value })}
              placeholder="98XXXXXXXX"
            />
          </div>
          <div>
            <Label>Monthly Base Salary ₹</Label>
            <Input
              type="number"
              min="0"
              value={form.sal}
              onChange={(e) => setForm({ ...form, sal: e.target.value })}
              placeholder="12000"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button type="button" variant="outline" className="w-full" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Add Trainer'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
