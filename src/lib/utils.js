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

export const calcEndDate = (start, months) => {
  const [y, m, d] = String(start).split('-').map(Number);
  const count = Number(months) || 1;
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

export const getPaid = (member) =>
  (member?.pays || []).reduce((sum, p) => sum + Number(p.a || 0), 0);

export const getDue = (member) =>
  Math.max(0, Math.round((Number(member?.fee || 0) - getPaid(member)) * 100) / 100);

export const buildWhatsAppText = (member, trainerName) => {
  const paid = getPaid(member);
  const due = getDue(member);
  const lines = [
    '*ABSOLUTE FITNESS CLUB*',
    `नाव: ${member.name}`,
    `${member.type === 'PT' ? 'Personal Training (PT)' : 'Gym'} Package: ${member.months} महिने`,
    ...(member.type === 'PT' ? [`Allocated Trainer: ${trainerName || 'Not Assigned'}`] : []),
    `कालावधी: ${formatDate(member.start)} ते ${formatDate(member.end)}`,
    `एकूण फी: ${formatMoney(member.fee)}`,
    `जमा रक्कम: ${formatMoney(paid)}`,
    `बाकी रक्कम: ${formatMoney(due)}`
  ];
  return lines.join('\n');
};

export const buildWhatsAppUrl = (member, trainerName) => {
  const digits = String(member.mob || '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return null;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(buildWhatsAppText(member, trainerName))}`;
};

export const EXPENSE_CATEGORIES = [
  'Staff salary',
  'PT salary',
  'भाडे (Rent)',
  'लाईट बिल',
  'Water jar',
  'Miscellaneous'
];

export const PACKAGE_DURATIONS = [
  { value: 1, label: '1 महिना', short: '1M' },
  { value: 3, label: '3 महिने', short: '3M' },
  { value: 6, label: '6 महिने', short: '6M' },
  { value: 12, label: '1 वर्ष', short: '1Y' }
];
