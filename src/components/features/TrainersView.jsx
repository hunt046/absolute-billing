'use client';

import { useState } from 'react';
import { Phone, Plus, UserCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { MemberCard } from './MemberCard';
import { formatMoney, getDue, getPaid, getPtShare } from '@/lib/utils';

export function TrainersView({
  trainers,
  members,
  onCreateTrainer,
  onDeleteTrainer,
  onPay,
  onRenew,
  onEdit,
  onDeleteMember,
  onReceipt,
  onIncrementSession
}) {
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ name: '', mob: '', sal: '' });
  const [saving, setSaving] = useState(false);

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
          <p className="text-xs text-muted-foreground">एकूण {trainers.length} ट्रेनर्स</p>
        </div>
        <Button className="shrink-0" onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4 shrink-0" />
          ट्रेनर जोडा
        </Button>
      </div>

      {trainers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <UserCheck className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">अजून ट्रेनर जोडलेला नाही</p>
            <p className="text-xs text-muted-foreground">PT packages असाइन करण्यासाठी ट्रेनर जोडा.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {trainers.map((t) => {
            const ptMembers = members.filter((m) => m.type === 'PT' && m.tr === t.id);
            const ptPaid = ptMembers.reduce((s, m) => s + getPaid(m), 0);
            const ptDue = ptMembers.reduce((s, m) => s + getDue(m), 0);
            const ptSplit = getPtShare(ptPaid);

            return (
              <div key={t.id} className="space-y-2.5">
                <Card className="border-blue-500/25">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
                          <span className="truncate">{t.name}</span>
                          <Badge variant="brand">
                            <Users className="h-3 w-3" /> {ptMembers.length} PT
                          </Badge>
                        </CardTitle>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          {t.mob && (
                            <a href={`tel:${t.mob}`} className="inline-flex items-center gap-1 hover:text-primary">
                              <Phone className="h-3 w-3" />
                              {t.mob}
                            </a>
                          )}
                          <span>
                            पगार: <b className="font-mono text-foreground">{formatMoney(t.sal)}</b>
                          </span>
                        </div>
                      </div>
                      <ConfirmDeleteButton className="shrink-0" onConfirm={() => onDeleteTrainer(t.id)} />
                    </div>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-xl bg-blue-500/10 px-3 py-2">
                      <span className="text-[11px] text-muted-foreground">Trainer Share (50%)</span>
                      <p className="font-mono text-sm font-bold text-primary">
                        {formatMoney(ptSplit.trainer)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 px-3 py-2">
                      <span className="text-[11px] text-muted-foreground">Gym Share (50%)</span>
                      <p className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(ptSplit.gym)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-secondary/70 px-3 py-2">
                      <span className="text-[11px] text-muted-foreground">एकूण PT जमा</span>
                      <p className="font-mono text-sm font-bold text-foreground">
                        {formatMoney(ptPaid)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-red-500/10 px-3 py-2">
                      <span className="text-[11px] text-muted-foreground">PT बाकी</span>
                      <p className="font-mono text-sm font-bold text-red-600 dark:text-red-400">
                        {formatMoney(ptDue)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {ptMembers.length > 0 && (
                  <div className="space-y-2 border-l-2 border-primary/35 pl-2.5">
                    {ptMembers.map((m, idx) => (
                      <MemberCard
                        key={m.id}
                        member={m}
                        trainerName={t.name}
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
              </div>
            );
          })}
        </div>
      )}

      <Sheet open={openAdd} onClose={() => setOpenAdd(false)} title="नवीन ट्रेनर जोडा">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label>ट्रेनरचे नाव *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="उदा. आकाश शिंदे"
              required
            />
          </div>
          <div>
            <Label>मोबाईल</Label>
            <Input
              type="tel"
              value={form.mob}
              onChange={(e) => setForm({ ...form, mob: e.target.value })}
              placeholder="98XXXXXXXX"
            />
          </div>
          <div>
            <Label>महिन्याचा PT पगार ₹</Label>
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
              रद्द
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'जतन होत आहे...' : 'ट्रेनर जोडा'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
