'use client';

import { useState } from 'react';
import { Gift, PauseCircle, PlayCircle, Plus, Trash2, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { OFFER_KINDS } from '@/lib/promo-offers';
import { formatDuration, formatMoney, PACKAGE_DURATIONS, uid } from '@/lib/utils';

const BASE_PLAN_OPTIONS = PACKAGE_DURATIONS.filter((d) => Number(d.value) > 0);

export function PromoOffersSettings({ offers = [], onSaveOffers, onStatus }) {
  const [kind, setKind] = useState(OFFER_KINDS.BONUS_MONTHS);
  const [form, setForm] = useState({
    title: '',
    baseMonths: 12,
    bonusMonths: 3,
    targetDays: 150,
    cashbackAmount: '',
    offerFee: ''
  });
  const [saving, setSaving] = useState(false);

  const persist = async (nextOffers, successMsg) => {
    setSaving(true);
    try {
      await onSaveOffers(nextOffers);
      onStatus?.(successMsg);
    } catch (err) {
      onStatus?.(err?.message || 'Unable to save promotional offers.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddOffer = async (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      onStatus?.('Please enter an offer title.');
      return;
    }

    const baseMonths = Math.max(1, Number(form.baseMonths) || 12);
    const offerFee = Math.max(0, Number(form.offerFee || 0));

    const rule =
      kind === OFFER_KINDS.ATTENDANCE_CASHBACK
        ? {
            id: uid(),
            kind,
            title,
            baseMonths,
            targetDays: Math.max(1, Math.round(Number(form.targetDays) || 1)),
            cashbackAmount: Math.max(0, Number(form.cashbackAmount || 0)),
            bonusMonths: 0,
            offerFee,
            active: true
          }
        : {
            id: uid(),
            kind: OFFER_KINDS.BONUS_MONTHS,
            title,
            baseMonths,
            bonusMonths: Math.max(1, Math.round(Number(form.bonusMonths) || 1)),
            targetDays: 0,
            cashbackAmount: 0,
            offerFee,
            active: true
          };

    await persist([...offers, rule], `Added offer: ${rule.title}`);
    setForm((prev) => ({
      ...prev,
      title: '',
      cashbackAmount: '',
      offerFee: ''
    }));
  };

  const handleToggleActive = async (id) => {
    const next = offers.map((o) => (o.id === id ? { ...o, active: !o.active } : o));
    await persist(next, 'Offer status updated.');
  };

  const handleDelete = async (id) => {
    const next = offers.filter((o) => o.id !== id);
    await persist(next, 'Offer deleted.');
  };

  return (
    <div className="space-y-3.5 rounded-2xl border border-blue-500/25 bg-blue-500/[0.04] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gift className="h-4 w-4 shrink-0 text-primary" />
          <h3 className="font-display text-base font-bold uppercase tracking-wide">
            Promotional Offers &amp; Cashback
          </h3>
        </div>
        <Badge variant="brand">Module Active</Badge>
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Configure custom bonus-month deals or attendance cashback challenges. All amounts &amp; day
        targets are editable anytime.
      </p>

      {/* Existing Configured Offers */}
      {offers.length > 0 && (
        <div className="space-y-2">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/90 p-2.5 text-xs"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate font-bold text-foreground">{offer.title}</span>
                  <Badge variant={offer.active ? 'success' : 'outline'} className="px-1.5 py-0 text-[10px]">
                    {offer.active ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {offer.kind === OFFER_KINDS.ATTENDANCE_CASHBACK
                    ? `${formatDuration(offer.baseMonths, 'short')} · ${offer.targetDays} Days -> ${formatMoney(offer.cashbackAmount)} Cashback`
                    : `${formatDuration(offer.baseMonths, 'short')} + ${offer.bonusMonths}M Free`}
                  {Number(offer.offerFee) > 0 ? ` · Fee: ${formatMoney(offer.offerFee)}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleActive(offer.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-secondary/70 px-2 text-[11px] font-semibold hover:text-primary"
                >
                  {offer.active ? (
                    <>
                      <PauseCircle className="h-3.5 w-3.5 text-amber-500" />
                      Pause
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                      Enable
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(offer.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white"
                  aria-label="Delete offer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offer Kind Switcher */}
      <form onSubmit={handleAddOffer} className="space-y-2.5 border-t border-border/70 pt-3">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-secondary/60 p-1">
          <button
            type="button"
            onClick={() => setKind(OFFER_KINDS.BONUS_MONTHS)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
              kind === OFFER_KINDS.BONUS_MONTHS
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Gift className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Bonus Months</span>
          </button>
          <button
            type="button"
            onClick={() => setKind(OFFER_KINDS.ATTENDANCE_CASHBACK)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
              kind === OFFER_KINDS.ATTENDANCE_CASHBACK
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Cashback Target</span>
          </button>
        </div>

        <div>
          <Label>Offer Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={
              kind === OFFER_KINDS.ATTENDANCE_CASHBACK
                ? 'e.g. 150-Day Cashback Challenge'
                : 'e.g. New Year Annual + 3M Free'
            }
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Label>Base Package</Label>
            <Select
              value={form.baseMonths}
              onChange={(e) => setForm({ ...form, baseMonths: Number(e.target.value) })}
            >
              {BASE_PLAN_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Preset Offer Fee ₹ (Optional)</Label>
            <Input
              type="number"
              min="0"
              value={form.offerFee}
              onChange={(e) => setForm({ ...form, offerFee: e.target.value })}
              placeholder="Leave 0 for manual fee"
            />
          </div>
        </div>

        {kind === OFFER_KINDS.BONUS_MONTHS ? (
          <div>
            <Label>Bonus Free Months *</Label>
            <Input
              type="number"
              min="1"
              max="24"
              value={form.bonusMonths}
              onChange={(e) => setForm({ ...form, bonusMonths: e.target.value })}
              placeholder="e.g. 3"
              required
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
            <div>
              <Label>Target Attendance Days *</Label>
              <Input
                type="number"
                min="1"
                value={form.targetDays}
                onChange={(e) => setForm({ ...form, targetDays: e.target.value })}
                placeholder="e.g. 150"
                required
              />
            </div>
            <div>
              <Label>Cashback Amount ₹ *</Label>
              <Input
                type="number"
                min="0"
                value={form.cashbackAmount}
                onChange={(e) => setForm({ ...form, cashbackAmount: e.target.value })}
                placeholder="Enter amount"
                required
              />
            </div>
          </div>
        )}

        <Button type="submit" size="sm" className="w-full" disabled={saving}>
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span>{saving ? 'Saving Offer...' : 'Add Offer Rule'}</span>
        </Button>
      </form>
    </div>
  );
}
