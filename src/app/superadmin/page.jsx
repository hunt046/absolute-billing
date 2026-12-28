'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CalendarPlus,
  Check,
  Copy,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Moon,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  Users
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Sheet } from '@/components/ui/sheet';
import { PillTabs } from '@/components/ui/tabs';
import {
  DEFAULT_CLUB_ID,
  PLATFORM_BRAND,
  normalizeReceiptPrefix
} from '@/lib/club-constants';
import {
  FEATURE_MODULES,
  countEnabledClubFeatures,
  normalizeClubFeatures
} from '@/lib/feature-modules';
import { compressLogoFile, daysRemaining, formatDate, formatMoney, today, toIsoDate } from '@/lib/utils';
import { useTheme } from '@/lib/use-theme';

const CLUBS_PAGE_SIZE = 8;
const MONTHLY_PRICE = PLATFORM_BRAND.monthlyPrice || 399;

function oneYearFromToday() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return toIsoDate(d);
}

function slugifyName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

export default function SuperAdminPage() {
  const router = useRouter();
  const [clubs, setClubs] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activeLeadId, setActiveLeadId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const { theme, toggleTheme } = useTheme();

  const [sheet, setSheet] = useState({ open: false, mode: 'create', club: null });
  const [ownerSheet, setOwnerSheet] = useState({ open: false, club: null });
  const [ownerForm, setOwnerForm] = useState({ email: '', name: '', mob: '', password: '' });
  const [showOwnerPass, setShowOwnerPass] = useState(false);
  const [ownerError, setOwnerError] = useState('');
  const [savingOwner, setSavingOwner] = useState(false);
  const [featuresSheet, setFeaturesSheet] = useState({ open: false, club: null });
  const [featuresForm, setFeaturesForm] = useState({});
  const [savingFeatures, setSavingFeatures] = useState(false);
  const [welcomeBanner, setWelcomeBanner] = useState(null);
  const [showPass, setShowPass] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    subtitle: 'Club Billing',
    receiptPrefix: '',
    logoUrl: '/logo.jpg',
    phone: '',
    address: '',
    planExpiry: oneYearFromToday(),
    notes: '',
    adminName: '',
    adminEmail: '',
    adminMob: '',
    adminPassword: ''
  });

  const notify = useCallback((text, tone = 'success') => {
    setToast({ text, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const loadClubs = useCallback(async () => {
    try {
      const [res, leadsRes] = await Promise.all([
        fetch('/api/superadmin/clubs'),
        fetch('/api/superadmin/leads')
      ]);
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      if (res.status === 403) {
        router.replace('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load gyms.');
      setClubs(data.clubs || []);
      const leadsData = await leadsRes.json().catch(() => null);
      if (leadsData?.leads) setLeads(leadsData.leads);
    } catch (err) {
      notify(err.message || 'Failed to load platform clubs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, router]);

  useEffect(() => {
    loadClubs();
  }, [loadClubs]);

  const classifyClub = (c) => {
    if (c.status === 'suspended') return 'suspended';
    if (!c.planExpiry) return 'active';
    const dLeft = daysRemaining(c.planExpiry);
    if (dLeft <= 30) return 'expiring';
    return 'active';
  };

  const counts = useMemo(() => {
    const suspended = clubs.filter((c) => c.status === 'suspended').length;
    const active = clubs.filter((c) => c.status !== 'suspended').length;
    const expiring = clubs.filter((c) => c.status !== 'suspended' && c.planExpiry && daysRemaining(c.planExpiry) <= 30).length;
    return { all: clubs.length, active, expiring, suspended };
  }, [clubs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((c) => {
      const matchesQ =
        !q ||
        `${c.name} ${c.slug} ${c.phone || ''} ${c.address || ''}`.toLowerCase().includes(q);
      if (!matchesQ) return false;
      if (filter === 'all') return true;
      if (filter === 'active') return c.status !== 'suspended';
      if (filter === 'expiring') return c.status !== 'suspended' && Boolean(c.planExpiry) && daysRemaining(c.planExpiry) <= 30;
      return c.status === 'suspended';
    });
  }, [clubs, query, filter]);

  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(filtered.length / CLUBS_PAGE_SIZE));
    if (page > maxP) setPage(maxP);
  }, [filtered.length, page]);

  const pagedClubs = useMemo(
    () => filtered.slice((page - 1) * CLUBS_PAGE_SIZE, page * CLUBS_PAGE_SIZE),
    [filtered, page]
  );

  const openCreate = (lead = null) => {
    const gymName = lead?.gymName || '';
    setActiveLeadId(lead?.id || null);
    setForm({
      name: gymName,
      slug: gymName ? slugifyName(gymName) : '',
      subtitle: 'Club Billing',
      receiptPrefix: gymName ? normalizeReceiptPrefix('', gymName) : '',
      logoUrl: '/logo.jpg',
      phone: lead?.mob || '',
      address: lead?.city || '',
      planExpiry: oneYearFromToday(),
      notes: lead?.notes || '',
      adminName: lead?.name || '',
      adminEmail: '',
      adminMob: lead?.mob || '',
      adminPassword: ''
    });
    setShowPass(false);
    setFormError('');
    setSheet({ open: true, mode: 'create', club: null });
  };

  const openEdit = (club) => {
    setForm({
      name: club.name || '',
      slug: club.slug || '',
      subtitle: club.subtitle || 'Club Billing',
      receiptPrefix: club.receiptPrefix || '',
      logoUrl: club.logoUrl || '/logo.jpg',
      phone: club.phone || '',
      address: club.address || '',
      planExpiry: club.planExpiry || '',
      notes: club.notes || '',
      adminName: '',
      adminEmail: '',
      adminMob: '',
      adminPassword: ''
    });
    setFormError('');
    setSheet({ open: true, mode: 'edit', club });
  };

  const handleNameInput = (val) => {
    setForm((prev) => {
      if (sheet.mode === 'edit') return { ...prev, name: val };
      const prevAutoSlug = slugifyName(prev.name);
      const nextSlug = !prev.slug || prev.slug === prevAutoSlug ? slugifyName(val) : prev.slug;
      const prevAutoPrefix = normalizeReceiptPrefix('', prev.name);
      const nextPrefix =
        !prev.receiptPrefix || prev.receiptPrefix === prevAutoPrefix
          ? normalizeReceiptPrefix('', val)
          : prev.receiptPrefix;
      return { ...prev, name: val, slug: nextSlug, receiptPrefix: nextPrefix };
    });
  };

  const handleSaveClub = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) return setFormError('Gym name is required.');

    setSaving(true);
    try {
      if (sheet.mode === 'create') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminEmail.trim())) {
          setSaving(false);
          return setFormError('Valid Owner Admin email is required.');
        }
        if (form.adminPassword.length < 6) {
          setSaving(false);
          return setFormError('Password must be at least 6 characters.');
        }
        const res = await fetch('/api/superadmin/clubs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form)
        });
        const data = await res.json();
        if (!res.ok) return setFormError(data.message || 'Unable to onboard gym.');

        const loginUrl =
          typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login';
        if (activeLeadId) {
          await fetch(`/api/superadmin/leads/${encodeURIComponent(activeLeadId)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'onboarded' })
          }).catch(() => {});
          setActiveLeadId(null);
        }
        setWelcomeBanner({
          clubName: data.club.name,
          loginUrl,
          email: form.adminEmail.trim().toLowerCase(),
          password: form.adminPassword,
          planExpiry: data.club.planExpiry
        });
        await loadClubs();
        setSheet({ open: false, mode: 'create', club: null });
        notify(`${data.club.name} onboarded!`);
        return;
      }

      if (sheet.club) {
        const res = await fetch(`/api/superadmin/clubs/${encodeURIComponent(sheet.club.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            subtitle: form.subtitle,
            receiptPrefix: form.receiptPrefix,
            logoUrl: form.logoUrl,
            phone: form.phone,
            address: form.address,
            planExpiry: form.planExpiry,
            notes: form.notes
          })
        });
        const data = await res.json();
        if (!res.ok) return setFormError(data.message || 'Unable to update gym.');
        setClubs((prev) =>
          prev.map((c) => (c.id === data.club.id ? { ...c, ...data.club } : c))
        );
        setSheet({ open: false, mode: 'create', club: null });
        notify('Gym profile updated.');
      }
    } finally {
      setSaving(false);
    }
  };

  const openOwnerSheet = (club) => {
    setOwnerError('');
    setShowOwnerPass(false);
    setOwnerForm({
      email: club.ownerEmail || '',
      name: club.ownerName || `${club.name} Admin`,
      mob: club.phone || '',
      password: ''
    });
    setOwnerSheet({ open: true, club });
  };

  const handleSaveOwner = async (e) => {
    e.preventDefault();
    if (!ownerSheet.club) return;
    setOwnerError('');

    const cleanEmail = ownerForm.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return setOwnerError('Valid owner login email is required.');
    }
    if (!ownerForm.password || ownerForm.password.length < 6) {
      return setOwnerError('Password must be at least 6 characters.');
    }

    setSavingOwner(true);
    try {
      const res = await fetch(
        `/api/superadmin/clubs/${encodeURIComponent(ownerSheet.club.id)}/owner`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password: ownerForm.password,
            name: ownerForm.name.trim(),
            mob: ownerForm.mob.trim()
          })
        }
      );
      const data = await res.json();
      if (!res.ok) return setOwnerError(data.message || 'Unable to update owner credentials.');

      const loginUrl =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login';
      setWelcomeBanner({
        clubName: ownerSheet.club.name,
        loginUrl,
        email: cleanEmail,
        password: ownerForm.password,
        planExpiry: ownerSheet.club.planExpiry
      });
      await loadClubs();
      setOwnerSheet({ open: false, club: null });
      notify(`Owner login updated for ${ownerSheet.club.name}. Existing staff accounts preserved.`);
    } finally {
      setSavingOwner(false);
    }
  };

  const openFeaturesSheet = (club) => {
    setFeaturesForm(normalizeClubFeatures(club?.features));
    setFeaturesSheet({ open: true, club });
  };

  const handleSaveFeatures = async (e) => {
    e.preventDefault();
    if (!featuresSheet.club) return;
    setSavingFeatures(true);
    try {
      const res = await fetch(
        `/api/superadmin/clubs/${encodeURIComponent(featuresSheet.club.id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'set-features',
            features: featuresForm
          })
        }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data.message || 'Unable to update modules.', 'error');
        return;
      }
      setClubs((prev) => prev.map((c) => (c.id === data.club.id ? { ...c, ...data.club } : c)));
      setFeaturesSheet({ open: false, club: null });
      notify(`Updated add-on modules for ${data.club.name}.`);
    } finally {
      setSavingFeatures(false);
    }
  };

  const handleAction = async (club, action) => {
    const res = await fetch(`/api/superadmin/clubs/${encodeURIComponent(club.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.message || 'Action failed.', 'error');
      return;
    }
    setClubs((prev) => prev.map((c) => (c.id === data.club.id ? { ...c, ...data.club } : c)));
    notify(
      action === 'extend-month'
        ? `Extended ${data.club.name} by +1 month.`
        : action === 'extend-year'
          ? `Extended ${data.club.name} by +1 year.`
          : action === 'suspend'
            ? `${data.club.name} suspended.`
            : `${data.club.name} activated.`
    );
  };

  const handleDeleteClub = async (id) => {
    const res = await fetch(`/api/superadmin/clubs/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.message || 'Unable to delete gym.', 'error');
      return;
    }
    setClubs((prev) => prev.filter((c) => c.id !== id));
    notify('Club and its records deleted.');
  };

  const handleCopyLoginLink = async (club) => {
    const url = `${window.location.origin}/login`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(club.id);
      setTimeout(() => setCopiedId(''), 2000);
      notify(`Copied portal login link for ${club.name}`);
    } catch {
      notify(url);
    }
  };

  const handleDismissLead = async (leadId) => {
    await fetch(`/api/superadmin/leads/${encodeURIComponent(leadId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'archived' })
    }).catch(() => {});
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: 'archived' } : l)));
  };

  const handleCopyWelcomeText = async () => {
    if (!welcomeBanner) return;
    const msg = [
      `Welcome to *${welcomeBanner.clubName}* Billing Portal!`,
      `Login Link: ${welcomeBanner.loginUrl}`,
      `Admin Email: ${welcomeBanner.email}`,
      `Password: ${welcomeBanner.password}`,
      welcomeBanner.planExpiry ? `Valid Until: ${formatDate(welcomeBanner.planExpiry)}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      notify('Copied onboarding welcome message!');
    } catch {
      notify('Copy failed.', 'error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  const estMrr = counts.active * MONTHLY_PRICE;

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <BackgroundBeams />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-x-clip md:rounded-3xl md:border md:border-border/90 md:bg-background/80 md:shadow-[0_24px_80px_-20px_rgba(29,78,216,0.22)] md:backdrop-blur-2xl dark:md:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
        {/* Sticky Top Header */}
        <header className="safe-top sticky top-0 z-30 border-b border-border/80 bg-card/85 px-4 pb-3 backdrop-blur-xl sm:px-6 md:rounded-t-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-slate-950 ring-2 ring-primary/35 shadow-md">
                <img
                  src={PLATFORM_BRAND.logoUrl}
                  alt={`${PLATFORM_BRAND.name} Logo`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold uppercase leading-none tracking-wide">
                  {PLATFORM_BRAND.name} CONSOLE
                </h1>
                <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-widest text-primary">
                  White-Label SaaS Control
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/?view=gym"
                prefetch={false}
                className="flex h-9 items-center gap-1 rounded-xl border border-border bg-background/80 px-2.5 text-xs font-semibold text-muted-foreground hover:text-primary active:scale-95"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Default Gym</span>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground hover:text-primary active:scale-95"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-blue-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground hover:text-red-500 active:scale-95"
                aria-label="Logout"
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

        {/* Main Body */}
        <main className="flex-1 space-y-4 px-3.5 pb-12 pt-4 sm:px-6 sm:pt-6">
          {/* Header Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide sm:text-2xl">
                Onboarded Gyms & Plans
              </h2>
              <p className="text-xs text-muted-foreground">
                Create isolated white-label gym accounts & manage ₹{MONTHLY_PRICE}/mo plans
              </p>
            </div>
            <MovingBorderButton onClick={() => openCreate(null)}>
              <Plus className="h-4 w-4 shrink-0" />
              <span>Onboard New Gym</span>
            </MovingBorderButton>
          </div>

          {/* Website Product Inquiries / Leads */}
          {leads.some((l) => l.status === 'new') && (
            <Card className="border-indigo-500/35 bg-indigo-500/[0.06]">
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    New Website Setup Requests ({leads.filter((l) => l.status === 'new').length})
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {leads
                    .filter((l) => l.status === 'new')
                    .map((lead) => (
                      <div
                        key={lead.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/85 p-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{lead.gymName}</p>
                          <p className="truncate text-muted-foreground">
                            {lead.name} · {lead.mob}
                            {lead.city ? ` · ${lead.city}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button size="sm" onClick={() => openCreate(lead)}>
                            Onboard
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDismissLead(lead.id)}
                          >
                            Hide
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Newly Created Gym Welcome Banner */}
          {welcomeBanner && (
            <Card className="border-emerald-500/40 bg-emerald-500/[0.07]">
              <CardContent className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>{welcomeBanner.clubName} is Ready!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWelcomeBanner(null)}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-emerald-500/20 bg-background/80 p-3 font-mono text-xs sm:grid-cols-2">
                  <p className="truncate">
                    <span className="text-muted-foreground">URL: </span>
                    {welcomeBanner.loginUrl}
                  </p>
                  <p className="truncate">
                    <span className="text-muted-foreground">Login: </span>
                    {welcomeBanner.email} / {welcomeBanner.password}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={handleCopyWelcomeText}>
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  Copy WhatsApp Onboarding Message
                </Button>
              </CardContent>
            </Card>
          )}

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <Card className="border-blue-500/25 bg-blue-500/[0.06]">
              <CardContent className="p-3.5">
                <p className="text-xs font-semibold text-primary">Total Gyms</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{counts.all}</p>
              </CardContent>
            </Card>
            <Card className="border-emerald-500/25 bg-emerald-500/[0.06]">
              <CardContent className="p-3.5">
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Active Clubs</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{counts.active}</p>
              </CardContent>
            </Card>
            <Card className="border-amber-500/25 bg-amber-500/[0.06]">
              <CardContent className="p-3.5">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Expiring / Due</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{counts.expiring}</p>
              </CardContent>
            </Card>
            <Card className="border-indigo-500/25 bg-indigo-500/[0.06]">
              <CardContent className="p-3.5">
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Active MRR Value</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatMoney(estMrr)}</p>
              </CardContent>
            </Card>
          </div>

          {/* Search & Status Filter */}
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search gym name, slug, or mobile..."
                className="pl-10"
              />
            </div>
            <PillTabs
              layoutId="superadmin-club-tabs"
              value={filter}
              onChange={setFilter}
              items={[
                { value: 'all', label: 'All', count: counts.all },
                { value: 'active', label: 'Active', count: counts.active },
                { value: 'expiring', label: 'Renew', count: counts.expiring },
                { value: 'suspended', label: 'Paused', count: counts.suspended }
              ]}
            />
          </div>

          {/* Club Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-card/70" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <Building2 className="h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm font-semibold">No matching gyms</p>
                <p className="text-xs text-muted-foreground">Tap Onboard New Gym to add a white-label client.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {pagedClubs.map((c) => {
                  const isPrimary = c.id === DEFAULT_CLUB_ID;
                  const state = classifyClub(c);
                  const dLeft = c.planExpiry ? daysRemaining(c.planExpiry) : null;
                  const isExpired = dLeft !== null && dLeft < 0;

                  const badge =
                    state === 'suspended' ? (
                      <Badge variant="destructive">Suspended</Badge>
                    ) : isExpired ? (
                      <Badge variant="destructive">Expired ({Math.abs(dLeft)}d ago)</Badge>
                    ) : state === 'expiring' ? (
                      <Badge variant="warning">{dLeft === 0 ? 'Expires Today' : `${dLeft}d left`}</Badge>
                    ) : (
                      <Badge variant="success">Active</Badge>
                    );

                  return (
                    <Card key={c.id} className="flex h-full flex-col border-border/90">
                      <CardContent className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={c.logoUrl || '/logo.jpg'}
                              alt={`${c.name} Logo`}
                              className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-primary/30"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="truncate text-base font-bold">{c.name}</h3>
                                {isPrimary && <Badge variant="brand">Primary</Badge>}
                              </div>
                              <p className="truncate font-mono text-[11px] text-muted-foreground">
                                Club ID: {c.slug} · Prefix: {c.receiptPrefix}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0">{badge}</div>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-secondary/65 p-2.5 text-center text-xs">
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Members</p>
                            <p className="font-mono font-bold text-foreground">{c.membersCount ?? 0}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Logins</p>
                            <p className="font-mono font-bold text-foreground">{c.usersCount ?? 1}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Plan Expiry</p>
                            <p className="font-mono font-bold text-foreground">
                              {c.planExpiry ? formatDate(c.planExpiry) : 'Unlimited'}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-border/75 bg-secondary/35 px-3 py-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                                Owner
                              </span>
                              <Badge variant={c.ownerInDb ? 'success' : 'warning'} className="px-1.5 py-0 text-[10px]">
                                {c.ownerInDb ? 'DB Managed' : '.env Fallback'}
                              </Badge>
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-foreground">
                              {c.ownerEmail || 'Not configured'}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 shrink-0 px-2.5 text-xs"
                            onClick={() => openOwnerSheet(c)}
                          >
                            <KeyRound className="h-3.5 w-3.5 shrink-0 text-primary" />
                            {c.ownerInDb ? 'Owner Login' : 'Migrate Login'}
                          </Button>
                        </div>

                        {c.notes && (
                          <p className="mt-2 truncate text-[11px] text-muted-foreground">{c.notes}</p>
                        )}

                        <div className="mt-auto space-y-2 pt-3.5">
                          <div className="grid grid-cols-3 gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              className="w-full"
                              onClick={() => handleCopyLoginLink(c)}
                            >
                              {copiedId === c.id ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {copiedId === c.id ? 'Copied' : 'Copy Link'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full"
                              onClick={() => handleAction(c, 'extend-month')}
                            >
                              <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-primary" />
                              +1 Month
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full"
                              onClick={() => handleAction(c, 'extend-year')}
                            >
                              <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-primary" />
                              +1 Year
                            </Button>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                            <Button size="sm" variant="outline" className="w-full" onClick={() => openEdit(c)}>
                              <Edit3 className="h-3.5 w-3.5 shrink-0" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full"
                              onClick={() => openFeaturesSheet(c)}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-primary" />
                              Modules
                              {countEnabledClubFeatures(c) > 0 && (
                                <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-bold text-primary">
                                  {countEnabledClubFeatures(c)}
                                </span>
                              )}
                            </Button>
                            {!isPrimary ? (
                              <Button
                                size="sm"
                                variant={c.status === 'suspended' ? 'secondary' : 'outline'}
                                className="w-full"
                                onClick={() =>
                                  handleAction(c, c.status === 'suspended' ? 'activate' : 'suspend')
                                }
                              >
                                {c.status === 'suspended' ? (
                                  <>
                                    <PlayCircle className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                    Activate
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                    Suspend
                                  </>
                                )}
                              </Button>
                            ) : (
                              <div className="flex items-center justify-center rounded-lg border border-border/60 bg-secondary/40 text-[10px] font-semibold text-muted-foreground">
                                Protected
                              </div>
                            )}
                            {!isPrimary ? (
                              <ConfirmDeleteButton
                                className="w-full"
                                onConfirm={() => handleDeleteClub(c.id)}
                              />
                            ) : (
                              <div className="flex items-center justify-center rounded-lg border border-border/60 bg-secondary/40 text-[10px] font-semibold text-muted-foreground">
                                <Users className="mr-1 h-3 w-3" /> Live
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <Pagination
                page={page}
                totalItems={filtered.length}
                pageSize={CLUBS_PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </main>
      </div>

      {/* Onboard / Edit Gym Sheet */}
      <Sheet
        open={sheet.open}
        onClose={() => setSheet({ open: false, mode: 'create', club: null })}
        title={sheet.mode === 'create' ? 'Onboard New White-Label Gym' : 'Edit Gym Profile & Plan'}
        subtitle="Strict clubId isolation · Ready in 30 seconds"
      >
        <form onSubmit={handleSaveClub} className="space-y-3.5">
          {formError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
              {formError}
            </div>
          )}

          <div className="flex items-center gap-3">
            <img
              src={form.logoUrl || '/logo.jpg'}
              alt="Logo Preview"
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-primary/35"
            />
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-border bg-secondary/50 px-3 text-xs font-semibold hover:bg-secondary">
              <Upload className="h-3.5 w-3.5 shrink-0" />
              Upload Club Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await compressLogoFile(file);
                    setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
                  } catch {
                    setFormError('Invalid logo image file.');
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label>Gym Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => handleNameInput(e.target.value)}
                placeholder="e.g. Titan Fitness Club"
                required
              />
            </div>
            <div>
              <Label>Receipt Prefix</Label>
              <Input
                value={form.receiptPrefix}
                maxLength={6}
                onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value.toUpperCase() })}
                placeholder="TFC"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label>Login URL Slug *</Label>
              <Input
                value={form.slug}
                disabled={sheet.mode === 'edit'}
                onChange={(e) => setForm({ ...form, slug: slugifyName(e.target.value) })}
                placeholder="titan-fitness"
                required
              />
            </div>
            <div>
              <Label>Plan Expiry Date</Label>
              <Input
                type="date"
                value={form.planExpiry}
                onChange={(e) => setForm({ ...form, planExpiry: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label>Gym Phone</Label>
              <Input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="98XXXXXXXX"
              />
            </div>
            <div>
              <Label>Tagline</Label>
              <Input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Club Billing"
              />
            </div>
          </div>

          {sheet.mode === 'create' && (
            <div className="space-y-3 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Gym Owner Admin Login
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
                <div>
                  <Label>Owner Name</Label>
                  <Input
                    value={form.adminName}
                    onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                    placeholder="e.g. Vikram Deshmukh"
                  />
                </div>
                <div>
                  <Label>Owner Email *</Label>
                  <Input
                    type="email"
                    value={form.adminEmail}
                    onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                    placeholder="owner@titanfitness.in"
                    required
                  />
                </div>
              </div>
              <div>
                <Label>Temporary Password (min 6 chars) *</Label>
                <div className="relative">
                  <Input
                    type={showPass ? 'text' : 'password'}
                    value={form.adminPassword}
                    onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                    placeholder="Set login password"
                    className="pr-11"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <Label>Internal SaaS Notes (Optional)</Label>
            <Textarea
              className="min-h-[60px]"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={`e.g. Paid ₹${MONTHLY_PRICE}/mo via UPI · Next renewal next month`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setSheet({ open: false, mode: 'create', club: null })}
            >
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving...' : sheet.mode === 'create' ? 'Create Gym & Login' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Sheet>

      <Sheet
        open={ownerSheet.open}
        onClose={() => setOwnerSheet({ open: false, club: null })}
        title={ownerSheet.club ? `Owner Login · ${ownerSheet.club.name}` : 'Owner Login'}
        subtitle="Set or update the Gym Owner email & password in MongoDB. Existing secondary/staff accounts remain untouched."
      >
        <form onSubmit={handleSaveOwner} className="space-y-3.5">
          {ownerSheet.club && !ownerSheet.club.ownerInDb && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Currently using <code className="font-mono font-semibold">.env</code> fallback. Saving
              creates/updates only this owner login in MongoDB and keeps all existing staff logins intact.
            </div>
          )}

          {ownerError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {ownerError}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold">Owner Email *</label>
            <Input
              type="email"
              value={ownerForm.email}
              onChange={(e) => setOwnerForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="owner@gym.in"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Owner Display Name</label>
              <Input
                value={ownerForm.name}
                onChange={(e) => setOwnerForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Club Admin"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Mobile</label>
              <Input
                type="tel"
                value={ownerForm.mob}
                onChange={(e) => setOwnerForm((f) => ({ ...f, mob: e.target.value }))}
                placeholder="10-digit mobile"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">New Password * (min 6 chars)</label>
            <div className="relative">
              <Input
                type={showOwnerPass ? 'text' : 'password'}
                value={ownerForm.password}
                onChange={(e) => setOwnerForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Enter existing or new password"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowOwnerPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle password visibility"
              >
                {showOwnerPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setOwnerSheet({ open: false, club: null })}
            >
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={savingOwner}>
              {savingOwner ? 'Saving...' : 'Save Owner Login'}
            </Button>
          </div>
        </form>
      </Sheet>

      <Sheet
        open={featuresSheet.open}
        onClose={() => setFeaturesSheet({ open: false, club: null })}
        title={featuresSheet.club ? `Modules · ${featuresSheet.club.name}` : 'Add-On Modules'}
        subtitle="Existing core gym features stay active for all clubs. Toggle custom or add-on modules per gym below."
      >
        <form onSubmit={handleSaveFeatures} className="space-y-3.5">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <b>Core Modules (Always On):</b> Dashboard, Members &amp; PT 50/50, Inquiries, 1-Day Pass,
            Trainers, Expenses, WhatsApp/PDF Bills &amp; Excel Reports.
          </div>

          {FEATURE_MODULES.length === 0 ? (
            <div className="rounded-2xl border border-border/80 bg-secondary/45 p-4 text-center">
              <SlidersHorizontal className="mx-auto h-6 w-6 text-primary" />
              <p className="mt-2 text-sm font-bold text-foreground">
                Module Registry Ready (0 Add-Ons Yet)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Whenever we add a new custom feature (e.g. for Absolute Fitness or premium tiers) in{' '}
                <code className="font-mono font-semibold text-foreground">src/lib/feature-modules.js</code>,
                its ON/OFF toggle will automatically appear here per gym — defaulting OFF for everyone else.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {FEATURE_MODULES.map((mod) => {
                const enabled = Boolean(featuresForm[mod.key]);
                return (
                  <div
                    key={mod.key}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-border/85 bg-card p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-foreground">{mod.name}</span>
                        {mod.tag && (
                          <Badge variant={enabled ? 'brand' : 'outline'} className="px-1.5 py-0 text-[10px]">
                            {mod.tag}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{mod.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() =>
                        setFeaturesForm((prev) => ({ ...prev, [mod.key]: !prev[mod.key] }))
                      }
                      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        enabled ? 'bg-primary' : 'bg-muted-foreground/30'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setFeaturesSheet({ open: false, club: null })}
            >
              Close
            </Button>
            <Button
              type="submit"
              className="w-full"
              disabled={savingFeatures || FEATURE_MODULES.length === 0}
            >
              {savingFeatures ? 'Saving...' : 'Save Modules'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
