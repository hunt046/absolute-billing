import { calcEndDate, today, toIsoDate } from '@/lib/utils';

export const DEMO_STORAGE_KEY = 'fitledger_demo_sandbox_v1';

function shiftDays(baseIso, offsetDays) {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + offsetDays);
  return toIsoDate(d);
}

/**
 * Generates a realistic, date-relative gym sandbox dataset for `/demo`.
 * Strictly browser-only (`localStorage`) — never touches MongoDB.
 */
export function buildDemoSeed() {
  const nowIso = today();
  const ym = nowIso.slice(0, 7);
  const monthStart = `${ym}-01`;

  const attendanceHistory = Array.from({ length: 48 }, (_, idx) => shiftDays(nowIso, -(idx + 2))).reverse();

  return {
    club: {
      id: 'demo-sandbox',
      slug: 'demo-sandbox',
      name: 'IRON PULSE FITNESS',
      subtitle: 'Interactive Demo',
      receiptPrefix: 'IPF',
      logoUrl: '/images/fitledger-logo.jpg',
      phone: '9822001122',
      address: 'College Road, Nashik',
      status: 'active',
      planExpiry: '',
      features: { promoOffers: true }
    },
    user: {
      id: 'demo-admin',
      clubId: 'demo-sandbox',
      name: 'Demo Gym Owner',
      email: 'demo@fitledger.in',
      role: 'admin',
      active: true,
      isSuperAdmin: false
    },
    rates: { 0: 150, 1: 1500, 3: 4000, 6: 7000, 12: 10000 },
    offers: [
      {
        id: 'demo-bonus-12',
        kind: 'bonus_months',
        title: 'New Year Dhamaka (+3M Free)',
        baseMonths: 12,
        bonusMonths: 3,
        offerFee: 9000,
        active: true
      },
      {
        id: 'demo-cashback-150',
        kind: 'attendance_cashback',
        title: '150-Day Cashback Challenge',
        baseMonths: 12,
        targetDays: 150,
        cashbackAmount: 4000,
        offerFee: 10000,
        active: true
      }
    ],
    tr: [
      { id: 'demo-tr-1', clubId: 'demo-sandbox', name: 'Vikram Deshmukh', mob: '9823011223', sal: 18000 },
      { id: 'demo-tr-2', clubId: 'demo-sandbox', name: 'Snehal Jadhav', mob: '9765044556', sal: 15000 }
    ],
    mem: [
      {
        id: 'demo-m-1',
        clubId: 'demo-sandbox',
        name: 'Aarav Kulkarni',
        mob: '9890112233',
        type: 'PT',
        months: 3,
        tr: 'demo-tr-1',
        start: monthStart,
        end: calcEndDate(monthStart, 3),
        fee: 12000,
        sessionsTotal: 36,
        sessionsDone: 8,
        pays: [{ id: 'demo-p-1', d: nowIso, a: 12000, mode: 'UPI' }]
      },
      {
        id: 'demo-m-2',
        clubId: 'demo-sandbox',
        name: 'Riya Patil',
        mob: '9822334455',
        type: 'Gym',
        months: 12,
        tr: '',
        start: shiftDays(nowIso, -75),
        end: shiftDays(nowIso, 290),
        fee: 10000,
        sessionsTotal: 0,
        sessionsDone: 0,
        pays: [{ id: 'demo-p-2', d: monthStart, a: 10000, mode: 'Cash' }],
        offer: {
          id: 'demo-cashback-150',
          kind: 'attendance_cashback',
          title: '150-Day Cashback Challenge',
          baseMonths: 12,
          targetDays: 150,
          cashbackAmount: 4000,
          attendedDates: attendanceHistory,
          cashbackPaid: false,
          cashbackPaidDate: ''
        }
      },
      {
        id: 'demo-m-3',
        clubId: 'demo-sandbox',
        name: 'Sagar Shinde',
        mob: '9766554433',
        type: 'PT',
        months: 1,
        tr: 'demo-tr-2',
        start: monthStart,
        end: calcEndDate(monthStart, 1),
        fee: 5000,
        sessionsTotal: 12,
        sessionsDone: 4,
        pays: [{ id: 'demo-p-3', d: nowIso, a: 2000, mode: 'UPI' }]
      },
      {
        id: 'demo-m-4',
        clubId: 'demo-sandbox',
        name: 'Priya Joshi',
        mob: '9921009988',
        type: 'Gym',
        months: 12,
        tr: '',
        start: nowIso,
        end: calcEndDate(nowIso, 15),
        fee: 9000,
        sessionsTotal: 0,
        sessionsDone: 0,
        pays: [{ id: 'demo-p-4', d: nowIso, a: 9000, mode: 'Card' }],
        offer: {
          id: 'demo-bonus-12',
          kind: 'bonus_months',
          title: 'New Year Dhamaka (+3M Free)',
          baseMonths: 12,
          bonusMonths: 3
        }
      },
      {
        id: 'demo-m-5',
        clubId: 'demo-sandbox',
        name: 'Karan Verma',
        mob: '9011223344',
        type: 'Gym',
        months: 0,
        tr: '',
        start: nowIso,
        end: nowIso,
        fee: 150,
        sessionsTotal: 0,
        sessionsDone: 0,
        pays: [{ id: 'demo-p-5', d: nowIso, a: 150, mode: 'Cash' }]
      },
      {
        id: 'demo-m-6',
        clubId: 'demo-sandbox',
        name: 'Neha Pawar',
        mob: '9850667788',
        type: 'Gym',
        months: 1,
        tr: '',
        start: shiftDays(nowIso, -27),
        end: shiftDays(nowIso, 3),
        fee: 1500,
        sessionsTotal: 0,
        sessionsDone: 0,
        pays: [{ id: 'demo-p-6', d: shiftDays(nowIso, -27), a: 1500, mode: 'Cash' }]
      }
    ],
    inq: [
      {
        id: 'demo-q-1',
        clubId: 'demo-sandbox',
        name: 'Omkar Sawant',
        mob: '9881223344',
        interestedType: 'PT',
        months: 3,
        tr: 'demo-tr-1',
        expectedStartDate: nowIso,
        quotedFee: 11000,
        notes: 'Visited morning batch · Ready to start today',
        status: 'open'
      },
      {
        id: 'demo-q-2',
        clubId: 'demo-sandbox',
        name: 'Tanvi Gore',
        mob: '9823445566',
        interestedType: 'Gym',
        months: 6,
        tr: '',
        expectedStartDate: shiftDays(nowIso, 2),
        quotedFee: 7000,
        notes: 'Asked for evening cardio & strength batch',
        status: 'open'
      }
    ],
    ex: [
      {
        id: 'demo-e-1',
        clubId: 'demo-sandbox',
        cat: 'Rent & Electricity',
        note: 'Monthly studio floor maintenance',
        a: 8500,
        d: monthStart,
        mode: 'Bank'
      },
      {
        id: 'demo-e-2',
        clubId: 'demo-sandbox',
        cat: 'Equipment',
        note: 'Cable attachment & chalk stock',
        a: 1800,
        d: nowIso,
        mode: 'Cash'
      }
    ]
  };
}
