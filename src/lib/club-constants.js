export const DEFAULT_CLUB_ID = 'absolute-fitness';

export const PLATFORM_BRAND = {
  name: process.env.NEXT_PUBLIC_PLATFORM_NAME || 'FitLedger',
  tagline: 'Gym Billing, PT & Revenue Operating System',
  logoUrl: '/images/fitledger-logo.jpg',
  annualPrice: 4999,
  whatsappNumber: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || ''
};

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
  planExpiry: ''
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
    notes: String(club.notes || '').trim()
  };
}
