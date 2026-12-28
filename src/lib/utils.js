import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const toIsoDate = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const today = () => toIsoDate(new Date());

export const normalizeDuration = (months) => {
  if (months === 0 || months === '0') return 0;
  const n = Number(months);
  return Number.isFinite(n) && n > 0 ? n : 1;
};

export const isOneDayPass = (memberOrMonths) => {
  const val =
    typeof memberOrMonths === 'object' && memberOrMonths !== null
      ? memberOrMonths.months
      : memberOrMonths;
  return normalizeDuration(val) === 0;
};

export const formatDuration = (months, style = 'short') => {
  const count = normalizeDuration(months);
  if (count === 0) return style === 'long' ? '1 Day' : '1D';
  if (style === 'long') return `${count} ${count === 1 ? 'Month' : 'Months'}`;
  return count === 12 ? '1Y' : `${count}M`;
};

export const calcEndDate = (start, months) => {
  const count = normalizeDuration(months);
  if (count === 0) return String(start || '').slice(0, 10);
  const [y, m, d] = String(start).split('-').map(Number);
  const lastDay = new Date(y, m + count, 0).getDate();
  const end = new Date(y, m - 1 + count, Math.min(d, lastDay));
  if (d <= lastDay) end.setDate(end.getDate() - 1);
  return toIsoDate(end);
};

export const daysRemaining = (endDate) => {
  const target = new Date(`${endDate}T00:00:00Z`).getTime();
  const now = new Date(`${today()}T00:00:00Z`).getTime();
  return Math.round((target - now) / 86400000);
};

export const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const formatDate = (isoStr) => {
  if (!isoStr || !isoStr.includes('-')) return isoStr || '';
  return isoStr.split('-').reverse().join('/');
};

export const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

export const getPtShare = (amount) => {
  const total = round2(amount);
  const trainer = round2(total * 0.5);
  const gym = round2(total - trainer);
  return { gym, trainer };
};

export const isPtMember = (member) => {
  const t = String(member?.type || '').trim().toUpperCase();
  return t === 'PT' || t.includes('PERSONAL');
};

export const matchesMonth = (dateStr, month) => {
  if (!dateStr || !month) return false;
  const s = String(dateStr).trim();
  if (s.startsWith(month)) return true;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    const ym = `${dmy[3]}-${dmy[2].padStart(2, '0')}`;
    return ym === month;
  }
  return false;
};

export const getPaid = (member) =>
  (member?.pays || []).reduce((sum, p) => sum + Number(p.a || 0), 0);

export const getDue = (member) =>
  Math.max(0, Math.round((Number(member?.fee || 0) - getPaid(member)) * 100) / 100);

export const buildWhatsAppText = (member, trainerName) => {
  const paid = getPaid(member);
  const due = getDue(member);
  const lines = [
    '*ABSOLUTE FITNESS CLUB*',
    `Name: ${member.name}`,
    `${member.type === 'PT' ? 'Personal Training (PT)' : 'Gym'} Package: ${formatDuration(member.months, 'long')}`,
    ...(member.type === 'PT' ? [`Allocated Trainer: ${trainerName || 'Not Assigned'}`] : []),
    `Validity: ${formatDate(member.start)} to ${formatDate(member.end)}`,
    `Total Fee: ${formatMoney(member.fee)}`,
    `Paid Amount: ${formatMoney(paid)}`,
    `Balance Due: ${formatMoney(due)}`
  ];
  return lines.join('\n');
};

export const buildWhatsAppUrl = (member, trainerName) => {
  const digits = String(member.mob || '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return null;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(buildWhatsAppText(member, trainerName))}`;
};

export const EXPENSE_CATEGORIES = [
  'Staff Salary',
  'PT Salary',
  'Rent',
  'Electricity Bill',
  'Water Jar',
  'Miscellaneous'
];

export const normalizeExpenseCategory = (cat) => {
  const map = {
    'Staff salary': 'Staff Salary',
    'PT salary': 'PT Salary',
    '\u092d\u093e\u0921\u0947 (Rent)': 'Rent',
    '\u0932\u093e\u0908\u091f \u092c\u093f\u0932': 'Electricity Bill',
    'Water jar': 'Water Jar'
  };
  return map[cat] || cat || 'Miscellaneous';
};

export const PACKAGE_DURATIONS = [
  { value: 0, label: '1 Day', short: '1D' },
  { value: 1, label: '1 Month', short: '1M' },
  { value: 3, label: '3 Months', short: '3M' },
  { value: 6, label: '6 Months', short: '6M' },
  { value: 12, label: '1 Year', short: '1Y' }
];
