import { formatDuration, today, uid } from '@/lib/utils';

export const OFFER_KINDS = {
  BONUS_MONTHS: 'bonus_months',
  ATTENDANCE_CASHBACK: 'attendance_cashback'
};

/**
 * Normalize a club-level promotional offer rule stored in Setting.offers.
 * Never assumes fixed fee or day counts — admins configure every amount.
 */
export function normalizeOfferRule(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const kind =
    raw.kind === OFFER_KINDS.ATTENDANCE_CASHBACK
      ? OFFER_KINDS.ATTENDANCE_CASHBACK
      : OFFER_KINDS.BONUS_MONTHS;
  const title = String(raw.title || '').trim();
  if (!title) return null;

  const baseMonths = Math.max(1, Number(raw.baseMonths) || 12);
  const offerFee = Math.max(0, Number(raw.offerFee) || 0);

  if (kind === OFFER_KINDS.ATTENDANCE_CASHBACK) {
    return {
      id: String(raw.id || uid()),
      kind,
      title,
      baseMonths,
      targetDays: Math.max(1, Math.round(Number(raw.targetDays) || 1)),
      cashbackAmount: Math.max(0, Number(raw.cashbackAmount) || 0),
      bonusMonths: 0,
      offerFee,
      active: raw.active !== false
    };
  }

  return {
    id: String(raw.id || uid()),
    kind,
    title,
    baseMonths,
    bonusMonths: Math.max(1, Math.round(Number(raw.bonusMonths) || 1)),
    targetDays: 0,
    cashbackAmount: 0,
    offerFee,
    active: raw.active !== false
  };
}

export function normalizeOfferList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = normalizeOfferRule(item);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    out.push(clean);
  }
  return out;
}

/**
 * Build or sanitize a member-level offer snapshot attached to a Member record.
 */
export function normalizeMemberOffer(raw) {
  if (!raw || typeof raw !== 'object' || !raw.kind) return null;
  const kind =
    raw.kind === OFFER_KINDS.ATTENDANCE_CASHBACK
      ? OFFER_KINDS.ATTENDANCE_CASHBACK
      : raw.kind === OFFER_KINDS.BONUS_MONTHS
        ? OFFER_KINDS.BONUS_MONTHS
        : null;
  if (!kind) return null;

  const dates = Array.isArray(raw.attendedDates)
    ? Array.from(
        new Set(
          raw.attendedDates
            .map((d) => String(d || '').trim().slice(0, 10))
            .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        )
      ).sort()
    : [];

  return {
    id: String(raw.id || ''),
    kind,
    title: String(raw.title || '').trim() || 'Promotional Offer',
    baseMonths: Math.max(0, Number(raw.baseMonths) || 0),
    bonusMonths: kind === OFFER_KINDS.BONUS_MONTHS ? Math.max(0, Math.round(Number(raw.bonusMonths) || 0)) : 0,
    targetDays:
      kind === OFFER_KINDS.ATTENDANCE_CASHBACK ? Math.max(1, Math.round(Number(raw.targetDays) || 1)) : 0,
    cashbackAmount:
      kind === OFFER_KINDS.ATTENDANCE_CASHBACK ? Math.max(0, Number(raw.cashbackAmount) || 0) : 0,
    attendedDates: dates,
    cashbackPaid: Boolean(raw.cashbackPaid),
    cashbackPaidDate: raw.cashbackPaid ? String(raw.cashbackPaidDate || '').slice(0, 10) : '',
    cashbackExpenseId: raw.cashbackPaid ? String(raw.cashbackExpenseId || '') : ''
  };
}

export function getOfferEffectiveMonths(baseMonths, offer) {
  const base = Number(baseMonths) || 0;
  if (offer?.kind === OFFER_KINDS.BONUS_MONTHS && Number(offer.bonusMonths) > 0) {
    return base + Number(offer.bonusMonths);
  }
  return base;
}

export function formatMemberPackageLabel(member, style = 'short') {
  const baseLabel = formatDuration(member?.months, style);
  const bonus = Number(member?.offer?.bonusMonths || 0);
  if (member?.offer?.kind === OFFER_KINDS.BONUS_MONTHS && bonus > 0) {
    return style === 'long'
      ? `${baseLabel} + ${bonus} ${bonus === 1 ? 'Month' : 'Months'} Free`
      : `${baseLabel} + ${bonus}M Free`;
  }
  return baseLabel;
}

export function getAttendanceStats(member, date = today()) {
  const offer = member?.offer;
  if (offer?.kind !== OFFER_KINDS.ATTENDANCE_CASHBACK) return null;
  const dates = Array.isArray(offer.attendedDates) ? offer.attendedDates : [];
  const target = Math.max(1, Number(offer.targetDays) || 1);
  const done = dates.length;
  const checkedInToday = dates.includes(date);
  const pct = Math.min(100, Math.round((done / target) * 100));
  const eligible = done >= target;
  return {
    done,
    target,
    remaining: Math.max(0, target - done),
    pct,
    checkedInToday,
    eligible,
    paid: Boolean(offer.cashbackPaid),
    paidDate: offer.cashbackPaidDate || '',
    reward: Number(offer.cashbackAmount || 0)
  };
}
