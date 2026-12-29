'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Crown,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Users
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { FloatingDock } from '@/components/aceternity/floating-dock';
import { Badge } from '@/components/ui/badge';
import { DashboardView } from '@/components/features/DashboardView';
import { InquiriesView } from '@/components/features/InquiriesView';
import { MembersView } from '@/components/features/MembersView';
import { TrainersView } from '@/components/features/TrainersView';
import { ExpensesView } from '@/components/features/ExpensesView';
import { MemberFormSheet, PaymentFormSheet } from '@/components/features/MemberSheets';
import { ReceiptSheet } from '@/components/features/ReceiptSheet';
import { SettingsSheet } from '@/components/features/SettingsSheet';
import { api } from '@/lib/api';
import { DEFAULT_CLUB } from '@/lib/club-constants';
import { buildReportDataset, exportExcelReport } from '@/lib/excel-reports';
import { daysRemaining, isOneDayPass, today, uid } from '@/lib/utils';
import { useTheme } from '@/lib/use-theme';

export default function BillingApp({ demoMode = false }) {
  const router = useRouter();
  const [club, setClub] = useState(DEFAULT_CLUB);
  const [db, setDb] = useState({ mem: [], inq: [], tr: [], ex: [], rates: { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 }, offers: [] });
  const [currentUser, setCurrentUser] = useState(null);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const { theme, toggleTheme } = useTheme();
  const [toast, setToast] = useState(null);

  const [memberSheet, setMemberSheet] = useState({ open: false, mode: 'new', member: null });
  const [paySheet, setPaySheet] = useState({ open: false, member: null });
  const [receiptSheet, setReceiptSheet] = useState({ open: false, member: null });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t && ['home', 'mem', 'tr', 'ex', 'inq'].includes(t)) setTab(t);
  }, []);

  const notify = useCallback((text, tone = 'success') => {
    setToast({ text, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAll = useCallback(async () => {
    try {
      const data = demoMode ? api.demoBootstrap() : await api.bootstrap();
      if (data.club) {
        setClub(data.club);
        if (typeof document !== 'undefined') {
          document.title = demoMode ? `${data.club.name} · Live Demo` : `${data.club.name} · Billing`;
        }
      }
      setDb({
        mem: data.mem || [],
        inq: data.inq || [],
        tr: data.tr || [],
        ex: data.ex || [],
        rates: data.rates || { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 },
        offers: data.offers || []
      });
      setCurrentUser(data.user || null);
      setStorageMode(data.mode || (demoMode ? 'demo-sandbox' : 'mongodb'));
    } catch (err) {
      if (!demoMode && err?.status === 401) {
        router.replace('/login');
        return;
      }
      notify(err.message || 'Failed to load club records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [demoMode, notify, router]);

  const handleResetDemo = () => {
    if (!demoMode) return;
    const fresh = api.resetDemo();
    setClub(fresh.club);
    setDb({
      mem: fresh.mem || [],
      inq: fresh.inq || [],
      tr: fresh.tr || [],
      ex: fresh.ex || [],
      rates: fresh.rates || { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 },
      offers: fresh.offers || []
    });
    setTab('home');
    notify('Demo sandbox reset to fresh sample gym!');
  };

  const handleDownloadDemoReport = async () => {
    try {
      const dataset = buildReportDataset(db, { periodType: 'monthly', month });
      const file = await exportExcelReport(dataset, club);
      notify(`Downloaded sample report: ${file}`);
    } catch {
      notify('Unable to generate Excel report.', 'error');
    }
  };

  const handleLogout = async () => {
    if (demoMode) {
      router.push('/');
      return;
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleMemberSubmit = async (payload) => {
    const { isInquiry, now, payMode, ...fields } = payload;

    if (isInquiry) {
      if (memberSheet.mode === 'edit-inquiry' && memberSheet.member) {
        const updated = await api.updateInquiry(memberSheet.member.id, fields, storageMode);
        setDb((prev) => ({
          ...prev,
          inq: prev.inq.map((q) => (q.id === updated.id ? updated : q))
        }));
        notify('Inquiry updated.');
        return;
      }
      const created = await api.createInquiry(fields, storageMode);
      setDb((prev) => ({ ...prev, inq: [...prev.inq, created] }));
      notify('Inquiry saved.');
      return;
    }

    if (memberSheet.mode === 'convert' && memberSheet.member) {
      const initialPays = now > 0 ? [{ id: uid(), d: today(), a: now, mode: payMode }] : [];
      const res = await api.convertInquiry(
        memberSheet.member.id,
        { ...fields, pays: initialPays },
        storageMode
      );
      setDb((prev) => ({
        ...prev,
        mem: [...prev.mem, res.member],
        inq: prev.inq.map((q) => (q.id === res.inquiry.id ? res.inquiry : q))
      }));
      notify('Inquiry moved to ongoing members!');
      return;
    }

    if (memberSheet.mode === 'edit' && memberSheet.member) {
      const updated = await api.updateMember(memberSheet.member.id, fields, storageMode);
      setDb((prev) => ({
        ...prev,
        mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
      }));
      notify('Member details updated.');
      return;
    }

    const initialPays = now > 0 ? [{ id: uid(), d: today(), a: now, mode: payMode }] : [];
    const created = await api.createMember({ ...fields, pays: initialPays }, storageMode);
    setDb((prev) => ({ ...prev, mem: [...prev.mem, created] }));
    notify(memberSheet.mode === 'renew' ? 'Package renewed successfully.' : 'New member saved.');
  };

  const handleDeleteInquiry = async (id) => {
    await api.deleteInquiry(id, storageMode);
    setDb((prev) => ({ ...prev, inq: prev.inq.filter((q) => q.id !== id) }));
    notify('Inquiry deleted.');
  };

  const handleAddPayment = async (memberId, payment) => {
    const updated = await api.addPayment(memberId, payment, storageMode);
    setDb((prev) => ({
      ...prev,
      mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
    }));
    notify('Payment recorded.');
  };

  const handleDeleteMember = async (id) => {
    await api.deleteMember(id, storageMode);
    setDb((prev) => ({ ...prev, mem: prev.mem.filter((m) => m.id !== id) }));
    notify('Member deleted.');
  };

  const handleIncrementSession = async (member) => {
    const nextDone = Math.min(Number(member.sessionsTotal || 0), Number(member.sessionsDone || 0) + 1);
    const updated = await api.updateMember(member.id, { sessionsDone: nextDone }, storageMode);
    setDb((prev) => ({
      ...prev,
      mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
    }));
    notify(`PT session logged (${nextDone}/${member.sessionsTotal}).`);
  };

  const handleCreateTrainer = async (payload) => {
    const created = await api.createTrainer(payload, storageMode);
    setDb((prev) => ({ ...prev, tr: [...prev.tr, created] }));
    notify('Trainer added.');
  };

  const handleDeleteTrainer = async (id) => {
    await api.deleteTrainer(id, storageMode);
    setDb((prev) => ({ ...prev, tr: prev.tr.filter((t) => t.id !== id) }));
    notify('Trainer removed.');
  };

  const handleCreateExpense = async (payload) => {
    const created = await api.createExpense(payload, storageMode);
    setDb((prev) => ({ ...prev, ex: [created, ...prev.ex] }));
    notify('Expense saved.');
  };

  const handleDeleteExpense = async (id) => {
    await api.deleteExpense(id, storageMode);
    setDb((prev) => ({ ...prev, ex: prev.ex.filter((e) => e.id !== id) }));
    notify('Expense deleted.');
  };

  const handleSaveRates = async (rates) => {
    const res = await api.updateSettings(rates, storageMode);
    setDb((prev) => ({ ...prev, rates: res.rates || rates }));
    notify('Package rates saved.');
  };

  const handleSaveOffers = async (offers) => {
    const res = await api.saveOffers(offers, storageMode);
    setDb((prev) => ({ ...prev, offers: res.offers || offers }));
    notify('Promotional offers updated.');
  };

  const handleOfferCheckIn = async (member, action = 'checkin') => {
    const res = await api.checkInOffer(member.id, { action, date: today() }, storageMode);
    if (res?.member) {
      setDb((prev) => ({
        ...prev,
        mem: prev.mem.map((m) => (m.id === res.member.id ? res.member : m))
      }));
      const done = (res.member.offer?.attendedDates || []).length;
      const target = res.member.offer?.targetDays || 0;
      notify(
        action === 'undo-checkin'
          ? `Removed today's check-in (${done}/${target}).`
          : `Attendance checked in (${done}/${target})!`
      );
    }
  };

  const handleSettleCashback = async (member) => {
    try {
      const res = await api.settleCashback(
        member.id,
        { recordExpense: true, payMode: 'Cash', date: today() },
        storageMode
      );
      if (res?.member) {
        setDb((prev) => ({
          ...prev,
          mem: prev.mem.map((m) => (m.id === res.member.id ? res.member : m)),
          ex: res.expense ? [res.expense, ...prev.ex] : prev.ex
        }));
        notify(
          res.expense
            ? `Cashback settled & ₹${res.expense.a} expense logged!`
            : 'Cashback settled!'
        );
      }
    } catch (err) {
      notify(err.message || 'Unable to settle cashback.', 'error');
    }
  };

  const handleSaveClub = async (patch) => {
    const res = await api.updateClub(patch, storageMode);
    if (res?.club) {
      setClub(res.club);
      if (typeof document !== 'undefined') {
        document.title = `${res.club.name} · Billing`;
      }
    }
    notify('Club branding updated.');
  };

  const handleRestoreBackup = async (payload) => {
    const data = await api.restoreBackup(payload, storageMode);
    setDb({
      mem: data.mem || [],
      inq: data.inq || [],
      tr: data.tr || [],
      ex: data.ex || [],
      rates: data.rates || { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 }
    });
    notify('Backup restored successfully.');
  };

  const expiringCount = db.mem.filter((x) => {
    if (isOneDayPass(x)) return false;
    const d = daysRemaining(x.end);
    const renewed = db.mem.some(
      (y) => y.id !== x.id && y.name === x.name && y.mob === x.mob && y.type === x.type && y.end > x.end
    );
    return d <= 7 && d >= -30 && !renewed;
  }).length;

  const dockItems = [
    { id: 'home', label: 'Dashboard', icon: LayoutDashboard, badge: expiringCount },
    { id: 'mem', label: 'Members', icon: Users },
    { id: 'tr', label: 'Trainers', icon: UserCheck },
    { id: 'ex', label: 'Expenses', icon: Receipt },
    ...(!demoMode && currentUser?.role === 'admin'
      ? [{ id: 'users', label: 'Users', icon: ShieldCheck, href: '/admin/users' }]
      : [])
  ];

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <BackgroundBeams />

      {/* Responsive App Container: Mobile Full-Screen App -> Desktop Wide Dashboard */}
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-x-clip md:rounded-3xl md:border md:border-border/90 md:bg-background/80 md:shadow-[0_24px_80px_-20px_rgba(29,78,216,0.22)] md:backdrop-blur-2xl dark:md:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
        {demoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-500/30 bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 px-3.5 py-2 text-white sm:px-6 md:rounded-t-3xl">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="h-3 w-3" /> Free Sandbox
              </span>
              <span className="hidden truncate font-medium text-blue-50 sm:inline">
                No login needed · Test adding members, PT splits, receipts &amp; offers in your browser
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-white/15 px-2.5 text-[11px] font-bold text-white hover:bg-white/25 active:scale-95"
              >
                <RotateCcw className="h-3 w-3 shrink-0" />
                Reset
              </button>
              <Link
                href="/#contact"
                prefetch={false}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-white px-2.5 text-[11px] font-extrabold text-blue-700 shadow-sm hover:bg-blue-50 active:scale-95"
              >
                <span>Start ₹399/Mo</span>
                <ArrowRight className="h-3 w-3 shrink-0" />
              </Link>
            </div>
          </div>
        )}

        {/* Sticky Top App Bar */}
        <header className={`${demoMode ? '' : 'safe-top '}sticky top-0 z-30 border-b border-border/80 bg-card/85 px-4 pb-3 pt-3 backdrop-blur-xl sm:px-6 ${demoMode ? '' : 'md:rounded-t-3xl'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={club?.logoUrl || '/logo.jpg'}
                alt={`${club?.name || DEFAULT_CLUB.name} Logo`}
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-primary/35 shadow-[0_4px_14px_-2px_rgba(37,99,235,0.4)]"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold uppercase leading-none tracking-wider">
                  {club?.name || DEFAULT_CLUB.name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {club?.subtitle || 'Club Billing'}
                  </span>
                  <Badge variant={storageMode === 'mongodb' ? 'success' : 'brand'} className="px-1.5 py-0 text-[9px]">
                    {storageMode === 'mongodb'
                      ? 'MongoDB'
                      : storageMode === 'demo-sandbox'
                        ? 'Live Demo'
                        : storageMode === 'local-file'
                          ? 'Local API'
                          : 'Offline'}
                  </Badge>
                  {currentUser && (
                    <Badge
                      variant={currentUser.role === 'admin' ? 'brand' : 'outline'}
                      className="px-1.5 py-0 text-[9px] uppercase"
                    >
                      {currentUser.role === 'admin' ? 'Admin' : 'Staff'}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {currentUser?.isSuperAdmin && (
                <Link
                  href="/superadmin"
                  prefetch={false}
                  className="hidden h-9 items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-600 hover:text-white active:scale-95 dark:text-amber-400 sm:flex"
                  aria-label="Platform Console"
                  title="White-Label SaaS Console"
                >
                  <Crown className="h-4 w-4 shrink-0" />
                  <span>SaaS</span>
                </Link>
              )}
              {!demoMode && currentUser?.role === 'admin' && (
                <>
                  <Link
                    href="/admin/reports"
                    prefetch={false}
                    className="hidden h-9 items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white active:scale-95 dark:text-emerald-400 sm:flex"
                    aria-label="Excel Reports"
                    title="Excel Reports (Daily, Monthly, Custom, All)"
                  >
                    <FileSpreadsheet className="h-4 w-4 shrink-0" />
                    <span>Reports</span>
                  </Link>
                  <Link
                    href="/admin/users"
                    prefetch={false}
                    className="flex h-9 items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-500/10 px-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground active:scale-95"
                    aria-label="Admin User Management"
                    title="User Management Dashboard"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">Users</span>
                  </Link>
                </>
              )}
              {demoMode && (
                <button
                  type="button"
                  onClick={handleDownloadDemoReport}
                  className="hidden h-9 items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white active:scale-95 dark:text-emerald-400 sm:flex"
                  aria-label="Download Sample Excel Report"
                  title="Download Sample 5-Sheet Excel Report"
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0" />
                  <span>Excel Demo</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground transition-colors hover:text-primary active:scale-95"
                aria-label="Toggle day/night theme"
                title={theme === 'dark' ? 'Switch to Day Blue theme' : 'Switch to Night Black theme'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-blue-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground transition-colors hover:text-primary active:scale-95"
                aria-label="Settings and Backup"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground transition-colors hover:text-red-500 active:scale-95"
                aria-label="Logout"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Floating Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className={`fixed inset-x-4 top-16 z-50 mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-full border px-4 py-1.5 text-center text-xs font-semibold shadow-lg backdrop-blur-xl ${
                toast.tone === 'error'
                  ? 'border-red-500/40 bg-red-600 text-white'
                  : 'border-blue-500/35 bg-primary text-primary-foreground'
              }`}
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Scroll Area */}
        <main className="flex-1 px-3.5 pb-28 pt-4 sm:px-6 sm:pt-5">
          {loading ? (
            <div className="space-y-3">
              <div className="h-36 animate-pulse rounded-2xl bg-card/80" />
              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-20 animate-pulse rounded-2xl bg-card/80" />
                <div className="h-20 animate-pulse rounded-2xl bg-card/80" />
                <div className="h-20 animate-pulse rounded-2xl bg-card/80" />
                <div className="h-20 animate-pulse rounded-2xl bg-card/80" />
              </div>
              <div className="h-32 animate-pulse rounded-2xl bg-card/80" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {tab === 'home' && (
                  <DashboardView
                    db={db}
                    club={club}
                    canManageCashback={currentUser?.role === 'admin'}
                    month={month}
                    onMonthChange={setMonth}
                    onNewMember={() => setMemberSheet({ open: true, mode: 'new', member: null })}
                    onOpenInquiries={() => setTab('inq')}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onReceipt={(m) => setReceiptSheet({ open: true, member: m })}
                    onIncrementSession={handleIncrementSession}
                    onOfferCheckIn={handleOfferCheckIn}
                    onSettleCashback={handleSettleCashback}
                  />
                )}
                {tab === 'inq' && (
                  <InquiriesView
                    inquiries={db.inq}
                    trainers={db.tr}
                    clubName={club?.name}
                    onBack={() => setTab('home')}
                    onNewInquiry={() => setMemberSheet({ open: true, mode: 'new-inquiry', member: null })}
                    onConvert={(q) => setMemberSheet({ open: true, mode: 'convert', member: q })}
                    onEdit={(q) => setMemberSheet({ open: true, mode: 'edit-inquiry', member: q })}
                    onDelete={handleDeleteInquiry}
                  />
                )}
                {tab === 'mem' && (
                  <MembersView
                    members={db.mem}
                    trainers={db.tr}
                    club={club}
                    canManageCashback={currentUser?.role === 'admin'}
                    onNewMember={() => setMemberSheet({ open: true, mode: 'new', member: null })}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onReceipt={(m) => setReceiptSheet({ open: true, member: m })}
                    onIncrementSession={handleIncrementSession}
                    onOfferCheckIn={handleOfferCheckIn}
                    onSettleCashback={handleSettleCashback}
                  />
                )}
                {tab === 'tr' && (
                  <TrainersView
                    trainers={db.tr}
                    members={db.mem}
                    club={club}
                    canManageCashback={currentUser?.role === 'admin'}
                    onCreateTrainer={handleCreateTrainer}
                    onDeleteTrainer={handleDeleteTrainer}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onReceipt={(m) => setReceiptSheet({ open: true, member: m })}
                    onIncrementSession={handleIncrementSession}
                    onOfferCheckIn={handleOfferCheckIn}
                    onSettleCashback={handleSettleCashback}
                  />
                )}
                {tab === 'ex' && (
                  <ExpensesView
                    expenses={db.ex}
                    month={month}
                    onMonthChange={setMonth}
                    onCreateExpense={handleCreateExpense}
                    onDeleteExpense={handleDeleteExpense}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Bottom Floating App Dock */}
      <FloatingDock items={dockItems} active={tab === 'inq' ? 'home' : tab} onSelect={setTab} />

      {/* Bottom Sheets */}
      <MemberFormSheet
        open={memberSheet.open}
        mode={memberSheet.mode}
        initialMember={memberSheet.member}
        trainers={db.tr}
        rates={db.rates}
        club={club}
        offers={db.offers}
        onClose={() => setMemberSheet({ open: false, mode: 'new', member: null })}
        onSubmit={handleMemberSubmit}
      />

      <PaymentFormSheet
        open={paySheet.open}
        member={paySheet.member}
        onClose={() => setPaySheet({ open: false, member: null })}
        onSubmit={handleAddPayment}
      />

      <ReceiptSheet
        open={receiptSheet.open}
        member={receiptSheet.member}
        trainerName={db.tr.find((t) => t.id === receiptSheet.member?.tr)?.name || ''}
        club={club}
        onClose={() => setReceiptSheet({ open: false, member: null })}
        onNotify={notify}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        db={db}
        club={club}
        currentUser={currentUser}
        storageMode={storageMode}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSaveClub={handleSaveClub}
        onSaveRates={handleSaveRates}
        onSaveOffers={handleSaveOffers}
        onDownloadDemoReport={demoMode ? handleDownloadDemoReport : undefined}
        onRestoreBackup={handleRestoreBackup}
        onLogout={handleLogout}
      />
    </div>
  );
}
