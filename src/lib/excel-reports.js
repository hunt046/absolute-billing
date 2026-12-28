import {
  formatDate,
  formatDuration,
  getDue,
  getPaid,
  getPtShare,
  isPtMember,
  normalizeDuration,
  normalizeExpenseCategory,
  round2,
  today,
  toIsoDate
} from '@/lib/utils';

const CURRENCY_FORMAT = '₹#,##0.00';

/**
 * Normalize YYYY-MM-DD, ISO timestamps, or DD/MM/YYYY strings to YYYY-MM-DD.
 */
export function normalizeIsoDate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return '';
}

/**
 * Compute inclusive start/end ISO range and display metadata from report filter options.
 */
export function resolveReportRange({
  periodType = 'monthly',
  dailyDate = today(),
  month = today().slice(0, 7),
  fromDate = today(),
  toDate = today()
} = {}) {
  if (periodType === 'daily') {
    const d = normalizeIsoDate(dailyDate) || today();
    return {
      periodType,
      start: d,
      end: d,
      label: `Daily (${formatDate(d)})`,
      fileSlug: `daily-${d}`
    };
  }

  if (periodType === 'monthly') {
    const m = /^\d{4}-\d{2}$/.test(String(month || '')) ? month : today().slice(0, 7);
    const [y, mon] = m.split('-').map(Number);
    const lastDay = new Date(y, mon, 0).getDate();
    const start = `${m}-01`;
    const end = `${m}-${String(lastDay).padStart(2, '0')}`;
    const monthName = new Date(y, mon - 1, 1).toLocaleString('en-IN', {
      month: 'short',
      year: 'numeric'
    });
    return {
      periodType,
      start,
      end,
      label: `Monthly (${monthName})`,
      fileSlug: `monthly-${m}`
    };
  }

  if (periodType === 'custom') {
    const a = normalizeIsoDate(fromDate) || today();
    const b = normalizeIsoDate(toDate) || a;
    const start = a <= b ? a : b;
    const end = a <= b ? b : a;
    return {
      periodType,
      start,
      end,
      label: `Custom (${formatDate(start)} to ${formatDate(end)})`,
      fileSlug: `custom-${start}_to_${end}`
    };
  }

  return {
    periodType: 'all',
    start: '',
    end: '',
    label: 'All Records (Complete History)',
    fileSlug: `all-records-${today()}`
  };
}

function inRange(isoDate, start, end) {
  if (!start && !end) return true;
  if (!isoDate) return false;
  if (start && isoDate < start) return false;
  if (end && isoDate > end) return false;
  return true;
}

/**
 * Build structured accounting and operational rows for both on-screen preview and Excel export.
 */
export function buildReportDataset(db = { mem: [], tr: [], ex: [] }, options = {}) {
  const membersList = Array.isArray(db.mem) ? db.mem : [];
  const trainersList = Array.isArray(db.tr) ? db.tr : [];
  const expensesList = Array.isArray(db.ex) ? db.ex : [];

  const range = resolveReportRange(options);
  const trainerMap = Object.fromEntries(trainersList.map((t) => [t.id, t.name]));

  const payments = [];
  const paidMemberIdsInPeriod = new Set();

  for (const m of membersList) {
    const pt = isPtMember(m);
    const tName = pt ? trainerMap[m.tr] || 'Not Assigned' : '—';
    for (const p of m.pays || []) {
      const iso = normalizeIsoDate(p.d);
      if (!inRange(iso, range.start, range.end)) continue;
      const amt = round2(p.a);
      const split = pt ? getPtShare(amt) : { gym: amt, trainer: 0 };
      paidMemberIdsInPeriod.add(m.id);
      payments.push({
        id: p.id || `${m.id}-${iso}-${amt}`,
        date: iso || p.d || '',
        memberId: m.id,
        memberName: m.name || '',
        mob: m.mob || '',
        packageType: pt ? 'Personal Training' : 'Gym',
        isPt: pt,
        months: normalizeDuration(m.months),
        trainerName: tName,
        mode: p.mode || 'Cash',
        amount: amt,
        gymShare: split.gym,
        trainerShare: split.trainer
      });
    }
  }
  payments.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const expenses = expensesList
    .map((e) => ({
      id: e.id,
      date: normalizeIsoDate(e.d) || e.d || '',
      category: normalizeExpenseCategory(e.cat),
      note: e.note || '',
      mode: e.mode || 'Cash',
      amount: round2(e.a)
    }))
    .filter((e) => inRange(e.date, range.start, range.end))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const filteredMembers = membersList
    .filter((m) => {
      if (range.periodType === 'all') return true;
      const startIso = normalizeIsoDate(m.start);
      const endIso = normalizeIsoDate(m.end);
      const joinedInPeriod = inRange(startIso, range.start, range.end);
      const paidInPeriod = paidMemberIdsInPeriod.has(m.id);
      const activeOverlap =
        Boolean(startIso && endIso) && startIso <= range.end && endIso >= range.start;
      return joinedInPeriod || paidInPeriod || activeOverlap;
    })
    .map((m) => {
      const pt = isPtMember(m);
      const fee = round2(m.fee);
      const paid = round2(getPaid(m));
      const due = round2(getDue(m));
      const splitPaid = pt ? getPtShare(paid) : { gym: paid, trainer: 0 };
      const todayIso = today();
      const status =
        m.end && m.end < todayIso
          ? 'Expired'
          : m.start && m.start > todayIso
            ? 'Upcoming'
            : 'Active';
      return {
        id: m.id,
        name: m.name || '',
        mob: m.mob || '',
        dob: m.dob || '',
        emergencyContact: m.emergencyContact || '',
        address: m.address || '',
        packageType: pt ? 'Personal Training' : 'Gym',
        isPt: pt,
        months: normalizeDuration(m.months),
        trainerName: pt ? trainerMap[m.tr] || 'Not Assigned' : '—',
        tr: m.tr || '',
        start: normalizeIsoDate(m.start) || m.start || '',
        end: normalizeIsoDate(m.end) || m.end || '',
        status,
        sessionsText: pt && Number(m.sessionsTotal) > 0 ? `${m.sessionsDone || 0}/${m.sessionsTotal}` : '—',
        fee,
        paid,
        due,
        gymShare: splitPaid.gym,
        trainerShare: splitPaid.trainer
      };
    })
    .sort((a, b) => String(b.start).localeCompare(String(a.start)));

  const trainers = trainersList.map((t) => {
    const assignedPt = membersList.filter((m) => isPtMember(m) && m.tr === t.id);
    const periodPtCollected = round2(
      payments
        .filter((p) => p.isPt && assignedPt.some((m) => m.id === p.memberId))
        .reduce((s, p) => s + p.amount, 0)
    );
    const periodSplit = getPtShare(periodPtCollected);
    const pendingDue = round2(assignedPt.reduce((s, m) => s + getDue(m), 0));
    const totalCollectedAllTime = round2(assignedPt.reduce((s, m) => s + getPaid(m), 0));
    return {
      id: t.id,
      name: t.name || '',
      mob: t.mob || '',
      salary: round2(t.sal),
      assignedPtCount: assignedPt.length,
      periodPtCollected,
      trainerShare: periodSplit.trainer,
      gymShare: periodSplit.gym,
      pendingDue,
      totalCollectedAllTime
    };
  });

  const totalCollection = round2(payments.reduce((s, p) => s + p.amount, 0));
  const gymIncome = round2(payments.filter((p) => !p.isPt).reduce((s, p) => s + p.amount, 0));
  const ptIncome = round2(payments.filter((p) => p.isPt).reduce((s, p) => s + p.amount, 0));
  const ptSplit = getPtShare(ptIncome);
  const netGymRevenue = round2(gymIncome + ptSplit.gym);
  const totalExpenses = round2(expenses.reduce((s, e) => s + e.amount, 0));
  const netProfit = round2(netGymRevenue - totalExpenses);
  const totalPendingDue = round2(membersList.reduce((s, m) => s + getDue(m), 0));
  const ptPendingDue = round2(membersList.filter(isPtMember).reduce((s, m) => s + getDue(m), 0));
  const activeMembersCount = membersList.filter(
    (m) => m.start <= today() && m.end >= today()
  ).length;

  return {
    range,
    generatedAt: toIsoDate(new Date()),
    summary: {
      totalCollection,
      gymIncome,
      ptIncome,
      ptGymShare: ptSplit.gym,
      ptTrainerShare: ptSplit.trainer,
      netGymRevenue,
      totalExpenses,
      netProfit,
      totalPendingDue,
      ptPendingDue,
      activeMembersCount,
      paymentsCount: payments.length,
      expensesCount: expenses.length,
      membersCount: filteredMembers.length,
      trainersCount: trainers.length
    },
    payments,
    expenses,
    members: filteredMembers,
    trainers
  };
}

const headerCell = (value) => ({
  value,
  fontWeight: 'bold',
  backgroundColor: '#1E3A8A',
  textColor: '#FFFFFF',
  align: 'center'
});

const totalLabelCell = (value) => ({
  value,
  fontWeight: 'bold',
  backgroundColor: '#EFF6FF',
  borderTopStyle: 'thin',
  borderTopColor: '#93C5FD'
});

const totalCurrencyCell = (value) => ({
  value: round2(value),
  type: Number,
  format: CURRENCY_FORMAT,
  fontWeight: 'bold',
  backgroundColor: '#EFF6FF',
  borderTopStyle: 'thin',
  borderTopColor: '#93C5FD'
});

const currencyCell = (value) => ({
  value: round2(value),
  type: Number,
  format: CURRENCY_FORMAT
});

const intCell = (value) => ({
  value: Math.round(Number(value || 0)),
  type: Number,
  format: '#,##0'
});

/**
 * Build write-excel-file multi-sheet definitions from a report dataset.
 */
export function buildReportSheets(dataset, club) {
  const { range, summary, payments, expenses, members, trainers } = dataset;
  const clubTitle = String(club?.name || 'ABSOLUTE FITNESS CLUB').trim().toUpperCase();

  const summaryData = [
    [
      {
        value: `${clubTitle} — FINANCIAL & BILLING REPORT`,
        fontWeight: 'bold',
        fontSize: 13,
        textColor: '#1E3A8A',
        columnSpan: 2
      },
      null
    ],
    [{ value: 'Report Period', fontWeight: 'bold' }, { value: range.label }],
    [{ value: 'Generated On', fontWeight: 'bold' }, { value: formatDate(dataset.generatedAt) }],
    [],
    [headerCell('Metric'), headerCell('Value')],
    [{ value: 'Total Collection (Period)' }, currencyCell(summary.totalCollection)],
    [{ value: 'Gym Package Collection (100% Gym)' }, currencyCell(summary.gymIncome)],
    [{ value: 'PT Package Collection (Gross)' }, currencyCell(summary.ptIncome)],
    [{ value: 'PT Gym Share (50%)' }, currencyCell(summary.ptGymShare)],
    [{ value: 'PT Trainer Share (50%)' }, currencyCell(summary.ptTrainerShare)],
    [{ value: 'Net Gym Revenue (Gym 100% + PT 50%)', fontWeight: 'bold' }, totalCurrencyCell(summary.netGymRevenue)],
    [{ value: 'Total Expenses (Period)' }, currencyCell(summary.totalExpenses)],
    [{ value: 'Net Profit / Loss (Gym Revenue - Expenses)', fontWeight: 'bold' }, totalCurrencyCell(summary.netProfit)],
    [],
    [{ value: 'Current Total Pending Dues (All Members)' }, currencyCell(summary.totalPendingDue)],
    [{ value: 'Current PT Pending Dues' }, currencyCell(summary.ptPendingDue)],
    [{ value: 'Active Members Today' }, intCell(summary.activeMembersCount)],
    [{ value: 'Payments in Report' }, intCell(summary.paymentsCount)],
    [{ value: 'Expenses in Report' }, intCell(summary.expensesCount)],
    [{ value: 'Members in Report' }, intCell(summary.membersCount)]
  ];

  const paymentsData = [
    [
      headerCell('Payment Date'),
      headerCell('Member Name'),
      headerCell('Mobile'),
      headerCell('Package'),
      headerCell('Duration'),
      headerCell('Allocated Trainer'),
      headerCell('Mode'),
      headerCell('Amount (₹)'),
      headerCell('Gym Share (₹)'),
      headerCell('Trainer Share (₹)')
    ],
    ...payments.map((p) => [
      { value: formatDate(p.date) },
      { value: p.memberName },
      { value: p.mob || '—' },
      { value: p.packageType },
      { value: formatDuration(p.months, 'long') },
      { value: p.trainerName },
      { value: p.mode },
      currencyCell(p.amount),
      currencyCell(p.gymShare),
      currencyCell(p.trainerShare)
    ]),
    [
      totalLabelCell('TOTAL'),
      totalLabelCell(`${payments.length} payment(s)`),
      totalLabelCell(''),
      totalLabelCell(''),
      totalLabelCell(''),
      totalLabelCell(''),
      totalLabelCell(''),
      totalCurrencyCell(summary.totalCollection),
      totalCurrencyCell(summary.netGymRevenue),
      totalCurrencyCell(summary.ptTrainerShare)
    ]
  ];

  const expensesData = [
    [
      headerCell('Date'),
      headerCell('Category'),
      headerCell('Payee / Notes'),
      headerCell('Mode'),
      headerCell('Amount (₹)')
    ],
    ...expenses.map((e) => [
      { value: formatDate(e.date) },
      { value: e.category },
      { value: e.note || '—' },
      { value: e.mode },
      currencyCell(e.amount)
    ]),
    [
      totalLabelCell('TOTAL'),
      totalLabelCell(`${expenses.length} expense(s)`),
      totalLabelCell(''),
      totalLabelCell(''),
      totalCurrencyCell(summary.totalExpenses)
    ]
  ];

  const membersData = [
    [
      headerCell('Name'),
      headerCell('Mobile'),
      headerCell('DOB'),
      headerCell('Emergency Contact'),
      headerCell('Address'),
      headerCell('Package'),
      headerCell('Duration'),
      headerCell('Allocated Trainer'),
      headerCell('Start Date'),
      headerCell('End Date'),
      headerCell('Status'),
      headerCell('PT Sessions'),
      headerCell('Total Fee (₹)'),
      headerCell('Total Paid (₹)'),
      headerCell('Pending Due (₹)'),
      headerCell('Paid Gym Share (₹)'),
      headerCell('Paid Trainer Share (₹)')
    ],
    ...members.map((m) => [
      { value: m.name },
      { value: m.mob || '—' },
      { value: m.dob ? formatDate(m.dob) : '—' },
      { value: m.emergencyContact || '—' },
      { value: m.address || '—' },
      { value: m.packageType },
      { value: formatDuration(m.months, 'long') },
      { value: m.trainerName },
      { value: formatDate(m.start) },
      { value: formatDate(m.end) },
      { value: m.status },
      { value: m.sessionsText },
      currencyCell(m.fee),
      currencyCell(m.paid),
      currencyCell(m.due),
      currencyCell(m.gymShare),
      currencyCell(m.trainerShare)
    ])
  ];

  const trainersData = [
    [
      headerCell('Trainer Name'),
      headerCell('Mobile'),
      headerCell('Base Salary (₹)'),
      headerCell('Assigned PT Members'),
      headerCell('Period PT Collected (₹)'),
      headerCell('Trainer 50% (₹)'),
      headerCell('Gym 50% (₹)'),
      headerCell('PT Pending Due (₹)'),
      headerCell('All-Time PT Paid (₹)')
    ],
    ...trainers.map((t) => [
      { value: t.name },
      { value: t.mob || '—' },
      currencyCell(t.salary),
      intCell(t.assignedPtCount),
      currencyCell(t.periodPtCollected),
      currencyCell(t.trainerShare),
      currencyCell(t.gymShare),
      currencyCell(t.pendingDue),
      currencyCell(t.totalCollectedAllTime)
    ])
  ];

  return [
    {
      sheet: 'Summary',
      data: summaryData,
      columns: [{ width: 42 }, { width: 28 }]
    },
    {
      sheet: 'Collections',
      data: paymentsData,
      columns: [
        { width: 14 },
        { width: 24 },
        { width: 14 },
        { width: 18 },
        { width: 12 },
        { width: 20 },
        { width: 10 },
        { width: 15 },
        { width: 15 },
        { width: 16 }
      ]
    },
    {
      sheet: 'Expenses',
      data: expensesData,
      columns: [{ width: 14 }, { width: 20 }, { width: 30 }, { width: 12 }, { width: 15 }]
    },
    {
      sheet: 'Members',
      data: membersData,
      columns: [
        { width: 22 },
        { width: 14 },
        { width: 13 },
        { width: 20 },
        { width: 28 },
        { width: 18 },
        { width: 12 },
        { width: 18 },
        { width: 13 },
        { width: 13 },
        { width: 11 },
        { width: 12 },
        { width: 14 },
        { width: 14 },
        { width: 15 },
        { width: 16 },
        { width: 18 }
      ]
    },
    {
      sheet: 'Trainers PT',
      data: trainersData,
      columns: [
        { width: 22 },
        { width: 14 },
        { width: 15 },
        { width: 18 },
        { width: 20 },
        { width: 15 },
        { width: 14 },
        { width: 17 },
        { width: 18 }
      ]
    }
  ];
}

/**
 * Trigger a client-side multi-sheet .xlsx download cleanly with zero server load.
 */
export async function exportExcelReport(dataset, club) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const sheets = buildReportSheets(dataset, club);
  const brandSlug = String(club?.slug || club?.name || 'club')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fileName = `${brandSlug || 'club'}-${dataset.range.fileSlug}.xlsx`;
  const workbook = await writeXlsxFile(sheets, {
    fontFamily: 'Calibri',
    fontSize: 11
  });
  await workbook.toFile(fileName);
  return fileName;
}
