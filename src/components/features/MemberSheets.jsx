'use client';

import { useEffect, useMemo, useState } from 'react';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { hasClubFeature } from '@/lib/feature-modules';
import {
  getOfferEffectiveMonths,
  normalizeMemberOffer,
  OFFER_KINDS
} from '@/lib/promo-offers';
import {
  calcEndDate,
  formatDate,
  formatDuration,
  formatMoney,
  getDue,
  getPtShare,
  normalizeDuration,
  PACKAGE_DURATIONS,
  today,
  toIsoDate
} from '@/lib/utils';

export function MemberFormSheet({
  open,
  mode,
  initialMember,
  trainers,
  rates,
  club,
  offers = [],
  onClose,
  onSubmit
}) {
  const [form, setForm] = useState({
    name: '',
    mob: '',
    dob: '',
    emergencyContact: '',
    address: '',
    type: 'Gym',
    months: 1,
    offerId: '',
    interestedType: 'Gym',
    tr: '',
    start: today(),
    fee: '',
    now: '',
    payMode: 'Cash',
    sessionsTotal: '',
    notes: ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialMember) {
      const validTr = trainers.some((t) => t.id === initialMember.tr) ? initialMember.tr : '';
      setForm({
        name: initialMember.name || '',
        mob: initialMember.mob || '',
        dob: initialMember.dob || '',
        emergencyContact: initialMember.emergencyContact || '',
        address: initialMember.address || '',
        type: initialMember.type || 'Gym',
        interestedType: initialMember.type || 'Gym',
        months: normalizeDuration(initialMember.months),
        offerId: initialMember.offer?.id || '',
        tr: validTr,
        start: initialMember.start || today(),
        fee: String(initialMember.fee ?? ''),
        now: '',
        payMode: 'Cash',
        sessionsTotal: initialMember.sessionsTotal ? String(initialMember.sessionsTotal) : '',
        notes: ''
      });
    } else if (mode === 'edit-inquiry' && initialMember) {
      const validTr = trainers.some((t) => t.id === initialMember.tr) ? initialMember.tr : '';
      setForm({
        name: initialMember.name || '',
        mob: initialMember.mob || '',
        dob: initialMember.dob || '',
        emergencyContact: initialMember.emergencyContact || '',
        address: initialMember.address || '',
        type: 'Inquiry',
        interestedType: initialMember.interestedType === 'PT' ? 'PT' : 'Gym',
        months: normalizeDuration(initialMember.months),
        tr: validTr,
        start: initialMember.expectedStartDate || today(),
        fee: initialMember.quotedFee ? String(initialMember.quotedFee) : '',
        now: '',
        payMode: 'Cash',
        sessionsTotal: '',
        notes: initialMember.notes || ''
      });
    } else if (mode === 'convert' && initialMember) {
      const validTr = trainers.some((t) => t.id === initialMember.tr) ? initialMember.tr : '';
      const months = normalizeDuration(initialMember.months);
      const interested = initialMember.interestedType === 'PT' ? 'PT' : 'Gym';
      const defaultFee =
        Number(initialMember.quotedFee) > 0
          ? String(initialMember.quotedFee)
          : rates?.[months] > 0
            ? String(rates[months])
            : '';
      setForm({
        name: initialMember.name || '',
        mob: initialMember.mob || '',
        dob: initialMember.dob || '',
        emergencyContact: initialMember.emergencyContact || '',
        address: initialMember.address || '',
        type: interested,
        interestedType: interested,
        months,
        offerId: '',
        tr: validTr,
        start: initialMember.expectedStartDate || today(),
        fee: defaultFee,
        now: '',
        payMode: 'Cash',
        sessionsTotal: '',
        notes: initialMember.notes || ''
      });
    } else if (mode === 'renew' && initialMember) {
      const nextDay = new Date(`${initialMember.end}T12:00:00`);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextIso = toIsoDate(nextDay);
      const start = nextIso > today() ? nextIso : today();
      const months = normalizeDuration(initialMember.months);
      const preset = rates?.[months] > 0 ? String(rates[months]) : String(initialMember.fee ?? '');
      const validTr = trainers.some((t) => t.id === initialMember.tr) ? initialMember.tr : '';
      setForm({
        name: initialMember.name || '',
        mob: initialMember.mob || '',
        dob: initialMember.dob || '',
        emergencyContact: initialMember.emergencyContact || '',
        address: initialMember.address || '',
        type: initialMember.type || 'Gym',
        interestedType: initialMember.type || 'Gym',
        months,
        offerId: '',
        tr: validTr,
        start,
        fee: preset,
        now: '',
        payMode: 'Cash',
        sessionsTotal: initialMember.sessionsTotal ? String(initialMember.sessionsTotal) : '',
        notes: ''
      });
    } else {
      const preset = rates?.[1] > 0 ? String(rates[1]) : '';
      const isInquiryStart = mode === 'new-inquiry';
      setForm({
        name: '',
        mob: '',
        dob: '',
        emergencyContact: '',
        address: '',
        type: isInquiryStart ? 'Inquiry' : 'Gym',
        interestedType: 'Gym',
        months: 1,
        offerId: '',
        tr: '',
        start: today(),
        fee: preset,
        now: '',
        payMode: 'Cash',
        sessionsTotal: '',
        notes: ''
      });
    }
  }, [open, mode, initialMember, rates, trainers]);

  const offersEnabled = hasClubFeature(club, 'promoOffers');
  const activeOffers = useMemo(
    () => (offersEnabled ? (offers || []).filter((o) => o.active !== false) : []),
    [offersEnabled, offers]
  );
  const selectedOfferRule = useMemo(() => {
    if (!offersEnabled || !form.offerId) return null;
    const fromRules = (offers || []).find((o) => o.id === form.offerId);
    if (fromRules) return fromRules;
    if (mode === 'edit' && initialMember?.offer?.id === form.offerId) {
      return initialMember.offer;
    }
    return null;
  }, [offersEnabled, form.offerId, offers, mode, initialMember]);

  const isInquiryMode = form.type === 'Inquiry';
  const effectiveMonths = selectedOfferRule
    ? getOfferEffectiveMonths(form.months, selectedOfferRule)
    : form.months;
  const computedEnd = !isInquiryMode && form.start ? calcEndDate(form.start, effectiveMonths) : '';

  const handleOfferChange = (offerId) => {
    if (!offerId) {
      setForm((prev) => ({ ...prev, offerId: '' }));
      return;
    }
    const rule = (offers || []).find((o) => o.id === offerId);
    if (!rule) {
      setForm((prev) => ({ ...prev, offerId: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      offerId: rule.id,
      months: normalizeDuration(rule.baseMonths || prev.months),
      fee: Number(rule.offerFee) > 0 ? String(rule.offerFee) : prev.fee
    }));
  };

  const handleMonthsChange = (monthsVal) => {
    const m = Number(monthsVal);
    setForm((prev) => ({
      ...prev,
      months: m,
      fee: mode !== 'edit' && rates?.[m] > 0 ? String(rates[m]) : prev.fee
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required.');

    if (isInquiryMode) {
      setSaving(true);
      try {
        await onSubmit({
          isInquiry: true,
          name: form.name.trim(),
          mob: form.mob.trim(),
          dob: form.dob,
          emergencyContact: form.emergencyContact.trim(),
          address: form.address.trim(),
          interestedType: form.interestedType === 'PT' ? 'PT' : 'Gym',
          months: normalizeDuration(form.months),
          tr: form.interestedType === 'PT' ? form.tr : '',
          expectedStartDate: form.start,
          quotedFee: Number(form.fee || 0),
          notes: form.notes.trim()
        });
        onClose();
      } catch (err) {
        setError(err.message || 'Unable to save inquiry.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const fee = Number(form.fee || 0);
    const now = Number(form.now || 0);
    if (fee < 0) return setError('Please enter a valid fee amount.');
    if (mode !== 'edit' && now > fee) return setError('Paid amount cannot exceed the total fee.');
    if (form.type === 'PT' && trainers.length > 0 && !form.tr) {
      return setError('Please select a trainer for Personal Training.');
    }

    setSaving(true);
    try {
      const preservedDates =
        mode === 'edit' && initialMember?.offer?.id === selectedOfferRule?.id
          ? initialMember?.offer?.attendedDates || []
          : [];
      const memberOffer = selectedOfferRule
        ? normalizeMemberOffer({
            ...selectedOfferRule,
            baseMonths: normalizeDuration(form.months),
            attendedDates: preservedDates,
            cashbackPaid:
              mode === 'edit' && initialMember?.offer?.id === selectedOfferRule?.id
                ? Boolean(initialMember?.offer?.cashbackPaid)
                : false,
            cashbackPaidDate:
              mode === 'edit' && initialMember?.offer?.id === selectedOfferRule?.id
                ? initialMember?.offer?.cashbackPaidDate || ''
                : '',
            cashbackExpenseId:
              mode === 'edit' && initialMember?.offer?.id === selectedOfferRule?.id
                ? initialMember?.offer?.cashbackExpenseId || ''
                : ''
          })
        : mode === 'edit' && initialMember?.offer && !form.offerId
          ? null
          : undefined;

      await onSubmit({
        isInquiry: false,
        name: form.name.trim(),
        mob: form.mob.trim(),
        dob: form.dob,
        emergencyContact: form.emergencyContact.trim(),
        address: form.address.trim(),
        type: form.type,
        months: normalizeDuration(form.months),
        tr: form.type === 'PT' ? form.tr : '',
        start: form.start,
        end: computedEnd,
        fee,
        sessionsTotal: form.type === 'PT' ? Number(form.sessionsTotal || 0) : 0,
        now: mode === 'edit' ? 0 : now,
        payMode: form.payMode,
        ...(memberOffer !== undefined ? { offer: memberOffer } : {})
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save member.');
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === 'edit'
      ? 'Edit Member'
      : mode === 'edit-inquiry'
        ? 'Edit Inquiry'
        : mode === 'convert'
          ? 'Convert Inquiry to Member'
          : mode === 'renew'
            ? 'Renew Package'
            : isInquiryMode
              ? 'New Gym / PT Inquiry'
              : 'New Member / PT';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      subtitle={
        isInquiryMode
          ? 'Save visitor details & expected joining date'
          : computedEnd
            ? `Auto End Date: ${formatDate(computedEnd)}`
            : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'convert' && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-medium text-primary">
            Inquiry details pre-filled. Verify Fee / Paid Today and save to move into Ongoing Members.
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
            {error}
          </div>
        )}

        <div>
          <Label>Full Name *</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Rohit Patil"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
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
            <Label>Package Type</Label>
            <Select
              value={form.type}
              disabled={mode === 'edit-inquiry'}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="Gym">Gym</option>
              <option value="PT">Personal Training</option>
              {(mode === 'new' || mode === 'new-inquiry' || mode === 'edit-inquiry') && (
                <option value="Inquiry">Inquiry</option>
              )}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Label>Date of Birth (DOB)</Label>
            <Input
              type="date"
              value={form.dob}
              max={today()}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
            />
          </div>
          <div>
            <Label>Emergency Contact</Label>
            <Input
              type="tel"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              placeholder="98XXXXXXXX / Name"
            />
          </div>
        </div>

        <div>
          <Label>Address</Label>
          <Textarea
            className="min-h-[64px]"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Street, Area, City"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Label>Duration</Label>
            <Select value={form.months} onChange={(e) => handleMonthsChange(e.target.value)}>
              {PACKAGE_DURATIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>{isInquiryMode ? 'Expected Start Date' : 'Join Date *'}</Label>
            <Input
              type="date"
              value={form.start}
              onChange={(e) => setForm({ ...form, start: e.target.value })}
              required={!isInquiryMode}
            />
          </div>
        </div>

        {isInquiryMode && (
          <div className="space-y-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
              <div>
                <Label>Interested Plan</Label>
                <Select
                  value={form.interestedType}
                  onChange={(e) => setForm({ ...form, interestedType: e.target.value })}
                >
                  <option value="Gym">Gym</option>
                  <option value="PT">Personal Training</option>
                </Select>
              </div>
              {form.interestedType === 'PT' && (
                <div>
                  <Label>Preferred Trainer (Optional)</Label>
                  <Select value={form.tr} onChange={(e) => setForm({ ...form, tr: e.target.value })}>
                    <option value="">Any Trainer</option>
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
            <div>
              <Label>Follow-up / Inquiry Notes</Label>
              <Textarea
                className="min-h-[60px]"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Wants morning batch, will start on expected date"
              />
            </div>
          </div>
        )}

        {!isInquiryMode && offersEnabled && (activeOffers.length > 0 || selectedOfferRule) && (
          <div className="space-y-2 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
            <Label>Promotional Offer (Optional)</Label>
            <Select value={form.offerId} onChange={(e) => handleOfferChange(e.target.value)}>
              <option value="">Regular Plan (No Offer)</option>
              {activeOffers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} (
                  {o.kind === OFFER_KINDS.ATTENDANCE_CASHBACK
                    ? `${o.targetDays}d -> ${formatMoney(o.cashbackAmount)} Cashback`
                    : `${formatDuration(o.baseMonths, 'short')} + ${o.bonusMonths}M Free`}
                  )
                </option>
              ))}
              {selectedOfferRule && !activeOffers.some((o) => o.id === selectedOfferRule.id) && (
                <option value={selectedOfferRule.id}>{selectedOfferRule.title} (Saved)</option>
              )}
            </Select>
            {selectedOfferRule && (
              <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                {selectedOfferRule.kind === OFFER_KINDS.ATTENDANCE_CASHBACK
                  ? `Challenge Active: Attend ${selectedOfferRule.targetDays} days to unlock ${formatMoney(selectedOfferRule.cashbackAmount)} cashback.`
                  : `Includes +${selectedOfferRule.bonusMonths} Bonus Free Months -> Total validity ends ${formatDate(computedEnd)}.`}
              </p>
            )}
          </div>
        )}

        {!isInquiryMode && form.type === 'PT' && (
          <div className="space-y-3 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
              <div>
                <Label>Allocated Trainer {trainers.length > 0 ? '*' : ''}</Label>
                <Select value={form.tr} onChange={(e) => setForm({ ...form, tr: e.target.value })}>
                  <option value="">Select trainer</option>
                  {trainers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>PT Sessions (Optional)</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.sessionsTotal}
                  onChange={(e) => setForm({ ...form, sessionsTotal: e.target.value })}
                  placeholder="e.g. 24"
                />
              </div>
            </div>

            {Number(form.fee) > 0 && (
              <div className="rounded-xl border border-blue-500/20 bg-background/75 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-primary">
                  <span>PT 50% / 50% Share</span>
                  <span className="font-mono">
                    Gym {formatMoney(getPtShare(form.fee).gym)} · Trainer {formatMoney(getPtShare(form.fee).trainer)}
                  </span>
                </div>
                {mode !== 'edit' && Number(form.now) > 0 && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Paid Today ({formatMoney(form.now)}): Gym{' '}
                    <b className="font-mono text-foreground">{formatMoney(getPtShare(form.now).gym)}</b> · Trainer{' '}
                    <b className="font-mono text-primary">{formatMoney(getPtShare(form.now).trainer)}</b>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          <div className={isInquiryMode || mode === 'edit' ? 'col-span-2' : ''}>
            <Label>{isInquiryMode ? 'Quoted Fee ₹ (Optional)' : 'Total Fee ₹ *'}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.fee}
              onChange={(e) => setForm({ ...form, fee: e.target.value })}
              placeholder="1500"
              required={!isInquiryMode}
            />
          </div>
          {!isInquiryMode && mode !== 'edit' && (
            <div>
              <Label>Paid Today ₹</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.now}
                onChange={(e) => setForm({ ...form, now: e.target.value })}
                placeholder="0"
              />
            </div>
          )}
        </div>

        {!isInquiryMode && mode !== 'edit' && Number(form.now) > 0 && (
          <div>
            <Label>Payment Mode</Label>
            <Select value={form.payMode} onChange={(e) => setForm({ ...form, payMode: e.target.value })}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Bank">Bank</option>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button type="button" variant="outline" className="w-full" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving
              ? 'Saving...'
              : isInquiryMode
                ? 'Save Inquiry'
                : mode === 'convert'
                  ? 'Convert to Member'
                  : 'Save Member'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export function PaymentFormSheet({ open, member, onClose, onSubmit }) {
  const due = member ? getDue(member) : 0;
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState('Cash');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !member) return;
    setAmount(String(getDue(member)));
    setDate(today());
    setMode('Cash');
    setError('');
  }, [open, member]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0 || val > due + 0.001) {
      return setError(`Amount must be between ₹1 and ${formatMoney(due)}.`);
    }
    setSaving(true);
    try {
      await onSubmit(member.id, { a: val, d: date, mode });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={member ? `${member.name} · Collect Payment` : 'Collect Payment'}
      subtitle={`Total Due: ${formatMoney(due)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" size="sm" variant="secondary" className="w-full" onClick={() => setAmount(String(due))}>
            Full {formatMoney(due)}
          </Button>
          {due >= 2 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => setAmount(String(Math.round(due / 2)))}
            >
              Half {formatMoney(Math.round(due / 2))}
            </Button>
          )}
        </div>

        <div>
          <Label>Amount ₹ *</Label>
          <Input
            type="number"
            min="0.01"
            step="0.01"
            max={due}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <Label>Mode</Label>
            <Select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Bank">Bank</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Button type="button" variant="outline" className="w-full" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Recording...' : 'Record Payment'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
