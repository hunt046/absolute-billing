'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  Users
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { FloatingDock } from '@/components/aceternity/floating-dock';
import { Badge } from '@/components/ui/badge';
import { DashboardView } from '@/components/features/DashboardView';
import { MembersView } from '@/components/features/MembersView';
import { TrainersView } from '@/components/features/TrainersView';
import { ExpensesView } from '@/components/features/ExpensesView';
import { MemberFormSheet, PaymentFormSheet } from '@/components/features/MemberSheets';
import { SettingsSheet } from '@/components/features/SettingsSheet';
import { api } from '@/lib/api';
import { daysRemaining, today } from '@/lib/utils';

export default function BillingApp() {
  const router = useRouter();
  const [db, setDb] = useState({ mem: [], tr: [], ex: [], rates: { 1: 0, 3: 0, 6: 0, 12: 0 } });
  const [currentUser, setCurrentUser] = useState(null);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [theme, setTheme] = useState('light');
  const [themeReady, setThemeReady] = useState(false);
  const [toast, setToast] = useState(null);

  const [memberSheet, setMemberSheet] = useState({ open: false, mode: 'new', member: null });
  const [paySheet, setPaySheet] = useState({ open: false, member: null });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('afc_theme');
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
    } else if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    } else {
      setTheme('light');
    }
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('afc_theme', theme);
  }, [theme, themeReady]);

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
      const data = await api.bootstrap();
      setDb({
        mem: data.mem || [],
        tr: data.tr || [],
        ex: data.ex || [],
        rates: data.rates || { 1: 0, 3: 0, 6: 0, 12: 0 }
      });
      setCurrentUser(data.user || null);
      setStorageMode(data.mode || 'mongodb');
    } catch (err) {
      if (err?.status === 401) {
        router.replace('/login');
        return;
      }
      notify(err.message || 'डेटा लोड करताना त्रुटी आली.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleMemberSubmit = async (payload) => {
    const { now, payMode, ...fields } = payload;
    if (memberSheet.mode === 'edit' && memberSheet.member) {
      const updated = await api.updateMember(memberSheet.member.id, fields, storageMode);
      setDb((prev) => ({
        ...prev,
        mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
      }));
      notify('Member माहिती अपडेट झाली.');
      return;
    }

    const initialPays = now > 0 ? [{ d: today(), a: now, mode: payMode }] : [];
    const created = await api.createMember({ ...fields, pays: initialPays }, storageMode);
    setDb((prev) => ({ ...prev, mem: [...prev.mem, created] }));
    notify(memberSheet.mode === 'renew' ? 'Package Renew झाले.' : 'नवीन Member सेव्ह झाला.');
  };

  const handleAddPayment = async (memberId, payment) => {
    const updated = await api.addPayment(memberId, payment, storageMode);
    setDb((prev) => ({
      ...prev,
      mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
    }));
    notify('पेमेंट जमा झाले.');
  };

  const handleDeleteMember = async (id) => {
    await api.deleteMember(id, storageMode);
    setDb((prev) => ({ ...prev, mem: prev.mem.filter((m) => m.id !== id) }));
    notify('Member नोंद काढली.');
  };

  const handleIncrementSession = async (member) => {
    const nextDone = Math.min(Number(member.sessionsTotal || 0), Number(member.sessionsDone || 0) + 1);
    const updated = await api.updateMember(member.id, { sessionsDone: nextDone }, storageMode);
    setDb((prev) => ({
      ...prev,
      mem: prev.mem.map((m) => (m.id === updated.id ? updated : m))
    }));
    notify(`PT Session ${nextDone}/${member.sessionsTotal} नोंदवले.`);
  };

  const handleCreateTrainer = async (payload) => {
    const created = await api.createTrainer(payload, storageMode);
    setDb((prev) => ({ ...prev, tr: [...prev.tr, created] }));
    notify('ट्रेनर जोडला.');
  };

  const handleDeleteTrainer = async (id) => {
    await api.deleteTrainer(id, storageMode);
    setDb((prev) => ({ ...prev, tr: prev.tr.filter((t) => t.id !== id) }));
    notify('ट्रेनर नोंद काढली.');
  };

  const handleCreateExpense = async (payload) => {
    const created = await api.createExpense(payload, storageMode);
    setDb((prev) => ({ ...prev, ex: [created, ...prev.ex] }));
    notify('खर्च सेव्ह झाला.');
  };

  const handleDeleteExpense = async (id) => {
    await api.deleteExpense(id, storageMode);
    setDb((prev) => ({ ...prev, ex: prev.ex.filter((e) => e.id !== id) }));
    notify('खर्च नोंद काढली.');
  };

  const handleSaveRates = async (rates) => {
    const res = await api.updateSettings(rates, storageMode);
    setDb((prev) => ({ ...prev, rates: res.rates || rates }));
    notify('Package rates सेव्ह झाले.');
  };

  const handleRestoreBackup = async (payload) => {
    const data = await api.restoreBackup(payload, storageMode);
    setDb({
      mem: data.mem || [],
      tr: data.tr || [],
      ex: data.ex || [],
      rates: data.rates || { 1: 0, 3: 0, 6: 0, 12: 0 }
    });
    notify('Backup यशस्वीरीत्या restore झाले.');
  };

  const expiringCount = db.mem.filter((x) => {
    const d = daysRemaining(x.end);
    const renewed = db.mem.some(
      (y) => y.id !== x.id && y.name === x.name && y.mob === x.mob && y.type === x.type && y.end > x.end
    );
    return d <= 7 && d >= -30 && !renewed;
  }).length;

  const dockItems = [
    { id: 'home', label: 'हिशोब', icon: LayoutDashboard, badge: expiringCount },
    { id: 'mem', label: 'Members', icon: Users },
    { id: 'tr', label: 'Trainers', icon: UserCheck },
    { id: 'ex', label: 'खर्च', icon: Receipt }
  ];

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <BackgroundBeams />

      {/* Responsive App Container: Mobile Full-Screen App -> Desktop Wide Dashboard */}
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-3xl md:border md:border-border/90 md:bg-background/80 md:shadow-[0_24px_80px_-20px_rgba(29,78,216,0.22)] md:backdrop-blur-2xl dark:md:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
        {/* Sticky Top App Bar */}
        <header className="safe-top sticky top-0 z-30 border-b border-border/80 bg-card/85 px-4 pb-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="Absolute Fitness Logo"
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-primary/35 shadow-[0_4px_14px_-2px_rgba(37,99,235,0.4)]"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold uppercase leading-none tracking-wider">
                  ABSOLUTE FITNESS
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Club Billing
                  </span>
                  <Badge variant={storageMode === 'mongodb' ? 'success' : 'brand'} className="px-1.5 py-0 text-[9px]">
                    {storageMode === 'mongodb' ? 'MongoDB' : storageMode === 'local-file' ? 'Local API' : 'Offline'}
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
              {currentUser?.role === 'admin' && (
                <Link
                  href="/admin/users"
                  className="flex h-9 items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-500/10 px-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground active:scale-95"
                  aria-label="Admin User Management"
                  title="User Management Dashboard"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span className="hidden xs:inline">Users</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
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
          {!loading && currentUser && (
            <div className="mb-3.5 flex items-center justify-between gap-2 rounded-2xl border border-blue-500/25 bg-blue-500/[0.07] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  {currentUser.role === 'admin' ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-primary">
                      {currentUser.role === 'admin' ? 'Admin Login' : 'Staff Login'}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-foreground">
                      · {currentUser.name}
                    </span>
                  </div>
                  <p className="truncate text-[10px] text-muted-foreground">{currentUser.email}</p>
                </div>
              </div>

              {currentUser.role === 'admin' && (
                <Link
                  href="/admin/users"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary px-2.5 text-[11px] font-bold text-primary-foreground shadow-sm transition-transform active:scale-95"
                >
                  <span>Users</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          )}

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
                    month={month}
                    onMonthChange={setMonth}
                    onNewMember={() => setMemberSheet({ open: true, mode: 'new', member: null })}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onIncrementSession={handleIncrementSession}
                  />
                )}
                {tab === 'mem' && (
                  <MembersView
                    members={db.mem}
                    trainers={db.tr}
                    onNewMember={() => setMemberSheet({ open: true, mode: 'new', member: null })}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onIncrementSession={handleIncrementSession}
                  />
                )}
                {tab === 'tr' && (
                  <TrainersView
                    trainers={db.tr}
                    members={db.mem}
                    onCreateTrainer={handleCreateTrainer}
                    onDeleteTrainer={handleDeleteTrainer}
                    onPay={(m) => setPaySheet({ open: true, member: m })}
                    onRenew={(m) => setMemberSheet({ open: true, mode: 'renew', member: m })}
                    onEdit={(m) => setMemberSheet({ open: true, mode: 'edit', member: m })}
                    onDeleteMember={handleDeleteMember}
                    onIncrementSession={handleIncrementSession}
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
      <FloatingDock items={dockItems} active={tab} onSelect={setTab} />

      {/* Bottom Sheets */}
      <MemberFormSheet
        open={memberSheet.open}
        mode={memberSheet.mode}
        initialMember={memberSheet.member}
        trainers={db.tr}
        rates={db.rates}
        onClose={() => setMemberSheet({ open: false, mode: 'new', member: null })}
        onSubmit={handleMemberSubmit}
      />

      <PaymentFormSheet
        open={paySheet.open}
        member={paySheet.member}
        onClose={() => setPaySheet({ open: false, member: null })}
        onSubmit={handleAddPayment}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        db={db}
        currentUser={currentUser}
        storageMode={storageMode}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSaveRates={handleSaveRates}
        onRestoreBackup={handleRestoreBackup}
        onLogout={handleLogout}
      />
    </div>
  );
}
