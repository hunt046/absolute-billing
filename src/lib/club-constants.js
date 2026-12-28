import { normalizeClubFeatures } from '@/lib/feature-modules';

export const DEFAULT_CLUB_ID = 'absolute-fitness';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://fitledger.gaavconnect.in'
).replace(/\/+$/, '');

export const PLATFORM_BRAND = {
  name: process.env.NEXT_PUBLIC_PLATFORM_NAME || 'FitLedger',
  tagline: 'Gym Billing, PT & Revenue Operating System',
  logoUrl: '/images/fitledger-logo.jpg',
  monthlyPrice: 399,
  annualPrice: 4788,
  whatsappNumber: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || ''
};

export const PLATFORM_FAQS = [
  {
    q: 'How much does FitLedger gym billing software cost?',
    a: 'FitLedger costs ₹399 per month (about ₹13/day) per gym with unlimited members, unlimited walk-in inquiries, trainers, staff logins, and zero setup or per-member fees.'
  },
  {
    q: 'Does FitLedger calculate Personal Training (PT) 50/50 trainer splits automatically?',
    a: 'Yes. Whenever you add a Personal Training member or collect a PT installment, FitLedger automatically splits the amount 50% Gym Fund and 50% Trainer, prints the allocated trainer name on the bill, and tracks completed PT sessions.'
  },
  {
    q: 'Can we use our own gym name, logo, and WhatsApp receipt prefix?',
    a: 'Yes. FitLedger is 100% white-label. Your members see your own gym name, circular club logo, and custom receipt serial prefix on every digital bill, WhatsApp receipt image, and A4 PDF download.'
  },
  {
    q: 'Does it support 1-Day walk-in passes and trial inquiries?',
    a: 'Yes. Front-desk staff can bill 1-Day walk-in passes alongside 1M, 3M, 6M, and 1Y packages, record walk-in inquiries with expected joining dates, follow up on WhatsApp, and convert inquiries to active members in 1 tap.'
  },
  {
    q: 'Can owners export monthly and date-wise Excel reports?',
    a: 'Yes. Club admins can download Daily, Monthly, Custom Date Range, or All-Time 5-sheet Excel (.xlsx) workbooks covering Summary, Collections, Expenses, Members, and PT payouts.'
  }
];

export const DEFAULT_CLUB = {
  id: DEFAULT_CLUB_ID,
  slug: DEFAULT_CLUB_ID,
  name: 'ABSOLUTE FITNESS',
  subtitle: 'Club Billing',
  logoUrl: '/logo.jpg',
  receiptPrefix: 'AFC',
  phone: '',
  address: '',
  status: 'active',
  planExpiry: '',
  features: {}
};

export function normalizeReceiptPrefix(raw, fallbackName = '') {
  const clean = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  if (clean) return clean;
  const fromName = String(fallbackName || '')
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  return fromName || 'GYM';
}

export function normalizeClub(club) {
  if (!club) return { ...DEFAULT_CLUB };
  const name = String(club.name || DEFAULT_CLUB.name).trim() || DEFAULT_CLUB.name;
  return {
    id: String(club.id || DEFAULT_CLUB_ID),
    slug: String(club.slug || club.id || DEFAULT_CLUB_ID).toLowerCase(),
    name,
    subtitle: String(club.subtitle ?? DEFAULT_CLUB.subtitle).trim() || DEFAULT_CLUB.subtitle,
    logoUrl: String(club.logoUrl || DEFAULT_CLUB.logoUrl).trim() || DEFAULT_CLUB.logoUrl,
    receiptPrefix: normalizeReceiptPrefix(club.receiptPrefix, name),
    phone: String(club.phone || '').trim(),
    address: String(club.address || '').trim(),
    status: club.status === 'suspended' ? 'suspended' : 'active',
    planExpiry: String(club.planExpiry || '').trim(),
    notes: String(club.notes || '').trim(),
    features: normalizeClubFeatures(club.features)
  };
}
