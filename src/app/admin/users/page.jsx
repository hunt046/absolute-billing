'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Moon,
  Phone,
  Plus,
  Receipt,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  UserCheck,
  UserX,
  Users
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { FloatingDock } from '@/components/aceternity/floating-dock';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { PillTabs } from '@/components/ui/tabs';
import { Pagination } from '@/components/ui/pagination';
import { Sheet } from '@/components/ui/sheet';
import { ConfirmDeleteButton } from '@/components/ui/confirm-button';
import { DEFAULT_CLUB } from '@/lib/club-constants';
import { useTheme } from '@/lib/use-theme';

const USERS_PAGE_SIZE = 9;

export default function AdminUsersPage() {
  const router = useRouter();
  const [club, setClub] = useState(DEFAULT_CLUB);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const { theme, toggleTheme } = useTheme();

  const [userSheet, setUserSheet] = useState({ open: false, mode: 'create', user: null });
  const [passSheet, setPassSheet] = useState({ open: false, user: null });

  const [form, setForm] = useState({
    name: '',
    email: '',
    mob: '',
    role: 'staff',
    password: '',
    active: true
  });
  const [showCreatePass, setShowCreatePass] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [passError, setPassError] = useState('');

  const notify = useCallback((text, tone = 'success') => {
    setToast({ text, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const loadUsers = useCallback(async () => {
    try {
      const [res, clubRes] = await Promise.all([fetch('/api/users'), fetch('/api/club')]);
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      if (res.status === 403) {
        router.replace('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load users.');
      setUsers(data.users || []);
      const clubData = await clubRes.json().catch(() => null);
      if (clubData?.club) setClub(clubData.club);
    } catch (err) {
      notify(err.message || 'Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, router]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const counts = useMemo(
    () => ({
      all: users.length,
      admin: users.filter((u) => u.role === 'admin').length,
      staff: users.filter((u) => u.role === 'staff').length,
      disabled: users.filter((u) => u.active === false).length
    }),
    [users]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchesQ = !q || `${u.name} ${u.email} ${u.mob}`.toLowerCase().includes(q);
      const matchesF =
        filter === 'all' ||
        (filter === 'disabled' ? u.active === false : u.role === filter);
      return matchesQ && matchesF;
    });
  }, [users, query, filter]);

  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  useEffect(() => {
    const maxP = Math.max(1, Math.ceil(filtered.length / USERS_PAGE_SIZE));
    if (page > maxP) setPage(maxP);
  }, [filtered.length, page]);

  const pagedUsers = useMemo(
    () => filtered.slice((page - 1) * USERS_PAGE_SIZE, page * USERS_PAGE_SIZE),
    [filtered, page]
  );

  const openCreate = () => {
    setForm({ name: '', email: '', mob: '', role: 'staff', password: '', active: true });
    setShowCreatePass(false);
    setFormError('');
    setUserSheet({ open: true, mode: 'create', user: null });
  };

  const openEdit = (u) => {
    setForm({
      name: u.name || '',
      email: u.email || '',
      mob: u.mob || '',
      role: u.role || 'staff',
      password: '',
      active: u.active !== false
    });
    setFormError('');
    setUserSheet({ open: true, mode: 'edit', user: u });
  };

  const openPasswordReset = (u) => {
    setNewPass('');
    setConfirmPass('');
    setShowNewPass(false);
    setPassError('');
    setPassSheet({ open: true, user: u });
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      return setFormError('Name and email are required.');
    }
    if (userSheet.mode === 'create' && form.password.length < 6) {
      return setFormError('Password must be at least 6 characters.');
    }

    setSaving(true);
    try {
      if (userSheet.mode === 'create') {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form)
        });
        const data = await res.json();
        if (!res.ok) return setFormError(data.message || 'Unable to create login.');
        setUsers((prev) => [data.user, ...prev]);
        notify('New login created.');
      } else if (userSheet.user) {
        const res = await fetch(`/api/users/${encodeURIComponent(userSheet.user.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            mob: form.mob,
            role: form.role,
            active: form.active
          })
        });
        const data = await res.json();
        if (!res.ok) return setFormError(data.message || 'Unable to update user.');
        setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
        notify('User details updated.');
      }
      setUserSheet({ open: false, mode: 'create', user: null });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPassError('');
    if (newPass.length < 6) {
      return setPassError('New password must be at least 6 characters.');
    }
    if (newPass !== confirmPass) {
      return setPassError('Passwords do not match.');
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(passSheet.user.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPass })
      });
      const data = await res.json();
      if (!res.ok) return setPassError(data.message || 'Unable to update password.');
      setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      setPassSheet({ open: false, user: null });
      notify(`Password updated for ${data.user.name}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: u.active === false })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.message || 'Unable to update account status.', 'error');
      return;
    }
    setUsers((prev) => prev.map((row) => (row.id === data.user.id ? data.user : row)));
    notify(data.user.active ? 'Account activated.' : 'Account disabled.');
  };

  const handleDeleteUser = async (id) => {
    const res = await fetch(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      notify(data.message || 'Unable to delete user.', 'error');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== id));
    notify('User account deleted.');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <BackgroundBeams />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-x-clip md:rounded-3xl md:border md:border-border/90 md:bg-background/80 md:shadow-[0_24px_80px_-20px_rgba(29,78,216,0.22)] md:backdrop-blur-2xl dark:md:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
        {/* Sticky Top Bar */}
        <header className="safe-top sticky top-0 z-30 border-b border-border/80 bg-card/85 px-4 pb-3 backdrop-blur-xl sm:px-6 md:rounded-t-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href="/"
                prefetch={false}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background/80 px-2.5 text-xs font-semibold text-muted-foreground hover:text-primary active:scale-95"
                aria-label="Back to Billing"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Billing</span>
              </Link>
              <img
                src={club?.logoUrl || '/logo.jpg'}
                alt={`${club?.name || DEFAULT_CLUB.name} Logo`}
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-primary/35"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold uppercase leading-none tracking-wide">
                  USER MANAGEMENT
                </h1>
                <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-widest text-primary">
                  {club?.name || DEFAULT_CLUB.name} · Admin Panel
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/admin/reports"
                prefetch={false}
                className="flex h-9 items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-500/10 px-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground active:scale-95"
                aria-label="Excel Reports"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Reports</span>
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

        {/* Body */}
        <main className="flex-1 space-y-4 px-3.5 pb-28 pt-4 sm:px-6 sm:pt-6">
          {/* Header Action Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold uppercase tracking-wide sm:text-2xl">
                Club Logins & Roles
              </h2>
              <p className="text-xs text-muted-foreground">Bcrypt + JWT secured accounts</p>
            </div>
            <MovingBorderButton onClick={openCreate}>
              <Plus className="h-4 w-4 shrink-0" />
              <span>Create Login</span>
            </MovingBorderButton>
          </div>

          {/* Responsive KPI Summary: 2x2 mobile, 4 cols on tablet/desktop */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <Card className="border-blue-500/25 bg-blue-500/[0.06]">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between text-primary">
                  <span className="text-xs font-semibold">Total Logins</span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{counts.all}</p>
              </CardContent>
            </Card>
            <Card className="border-emerald-500/25 bg-emerald-500/[0.06]">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                  <span className="text-xs font-semibold">Active</span>
                  <UserCheck className="h-4 w-4" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">
                  {counts.all - counts.disabled}
                </p>
              </CardContent>
            </Card>
            <Card className="border-indigo-500/25 bg-indigo-500/[0.06]">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                  <span className="text-xs font-semibold">Admins</span>
                  <Shield className="h-4 w-4" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{counts.admin}</p>
              </CardContent>
            </Card>
            <Card className="border-red-500/25 bg-red-500/[0.05]">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between text-red-600 dark:text-red-400">
                  <span className="text-xs font-semibold">Disabled</span>
                  <UserX className="h-4 w-4" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{counts.disabled}</p>
              </CardContent>
            </Card>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_360px] md:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or mobile..."
                className="pl-10"
              />
            </div>

            <PillTabs
              layoutId="user-filter"
              value={filter}
              onChange={setFilter}
              items={[
                { value: 'all', label: 'All', count: counts.all },
                { value: 'admin', label: 'Admin', count: counts.admin },
                { value: 'staff', label: 'Staff', count: counts.staff },
                { value: 'disabled', label: 'Disabled', count: counts.disabled }
              ]}
            />
          </div>

          {/* User List */}
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <div className="h-36 animate-pulse rounded-2xl bg-card/80" />
              <div className="h-36 animate-pulse rounded-2xl bg-card/80" />
              <div className="hidden h-36 animate-pulse rounded-2xl bg-card/80 xl:block" />
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <ShieldCheck className="h-8 w-8 text-primary/60" />
                <p className="text-sm font-semibold">No user accounts found</p>
                <p className="text-xs text-muted-foreground">
                  Tap <b>Create Login</b> above to add a new Staff or Co-Admin account.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {pagedUsers.map((u, idx) => {
                    const initials = String(u.name || 'U')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((s) => s[0]?.toUpperCase() || '')
                      .join('');
                    const isActive = u.active !== false;

                    return (
                      <motion.div
                        key={u.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.18) }}
                        className="h-full"
                      >
                        <Card className={`flex h-full flex-col ${!isActive ? 'border-red-500/25 opacity-75' : ''}`}>
                          <CardContent className="flex flex-1 flex-col p-4">
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 font-display text-lg font-extrabold text-primary ring-1 ring-primary/25">
                                  {initials || 'U'}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <h3 className="truncate text-base font-bold">{u.name}</h3>
                                    <Badge variant={u.role === 'admin' ? 'brand' : 'outline'}>
                                      <Shield className="h-3 w-3" />
                                      {u.role === 'admin' ? 'Admin' : 'Staff'}
                                    </Badge>
                                  </div>
                                  <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <Mail className="h-3 w-3 shrink-0" />
                                      <span className="truncate">{u.email}</span>
                                    </span>
                                    {u.mob && (
                                      <span className="inline-flex items-center gap-1">
                                        <Phone className="h-3 w-3 shrink-0" />
                                        {u.mob}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <Badge variant={isActive ? 'success' : 'destructive'}>
                                {isActive ? 'Active' : 'Disabled'}
                              </Badge>
                            </div>

                            {/* Mobile-Responsive Action Grid */}
                            <div className="mt-auto space-y-2 border-t border-border/70 pt-3">
                              <div className="mt-3 grid grid-cols-2 gap-2">
                                <Button
                                  size="sm"
                                  className="w-full"
                                  onClick={() => openPasswordReset(u)}
                                >
                                  <KeyRound className="h-3.5 w-3.5 shrink-0" />
                                  Reset Password
                                </Button>
                                <Button
                                  size="sm"
                                  variant={isActive ? 'outline' : 'secondary'}
                                  className="w-full"
                                  onClick={() => handleToggleActive(u)}
                                >
                                  {isActive ? (
                                    <>
                                      <UserX className="h-3.5 w-3.5 shrink-0" />
                                      Disable
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="h-3.5 w-3.5 shrink-0" />
                                      Activate
                                    </>
                                  )}
                                </Button>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="w-full"
                                  onClick={() => openEdit(u)}
                                >
                                  <Edit3 className="h-3.5 w-3.5 shrink-0" />
                                  Edit Details
                                </Button>
                                <ConfirmDeleteButton
                                  className="w-full"
                                  label="Delete"
                                  onConfirm={() => handleDeleteUser(u.id)}
                                />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
              <Pagination
                page={page}
                totalItems={filtered.length}
                pageSize={USERS_PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit User Sheet */}
      <Sheet
        open={userSheet.open}
        onClose={() => setUserSheet({ open: false, mode: 'create', user: null })}
        title={userSheet.mode === 'create' ? 'Create New Login' : 'Edit User Details'}
        subtitle="Passwords are encrypted securely using Bcrypt"
      >
        <form onSubmit={handleSaveUser} className="space-y-3.5">
          {formError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
              {formError}
            </div>
          )}

          <div>
            <Label>Full Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Santosh Kamble"
              required
            />
          </div>

          <div>
            <Label>Email Address *</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@absolutefitness.in"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
            <div>
              <Label>Mobile</Label>
              <Input
                type="tel"
                value={form.mob}
                onChange={(e) => setForm({ ...form, mob: e.target.value })}
                placeholder="98XXXXXXXX"
              />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="staff">Staff (Billing Only)</option>
                <option value="admin">Admin (Full Control)</option>
              </Select>
            </div>
          </div>

          {userSheet.mode === 'create' && (
            <div>
              <Label>Password (min 6 characters) *</Label>
              <div className="relative">
                <Input
                  type={showCreatePass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter strong password"
                  className="pr-11"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePass((s) => !s)}
                  className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  {showCreatePass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setUserSheet({ open: false, mode: 'create', user: null })}
            >
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving...' : userSheet.mode === 'create' ? 'Create Login' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Sheet>

      {/* Update Password Sheet */}
      <Sheet
        open={passSheet.open}
        onClose={() => setPassSheet({ open: false, user: null })}
        title="Reset User Password"
        subtitle={passSheet.user ? `${passSheet.user.name} (${passSheet.user.email})` : undefined}
      >
        <form onSubmit={handleUpdatePassword} className="space-y-3.5">
          {passError && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
              {passError}
            </div>
          )}

          <div>
            <Label>New Password (min 6 characters) *</Label>
            <div className="relative">
              <Input
                type={showNewPass ? 'text' : 'password'}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Enter new password"
                className="pr-11"
                minLength={6}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPass((s) => !s)}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <Label>Confirm New Password *</Label>
            <Input
              type={showNewPass ? 'text' : 'password'}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="Re-enter password"
              minLength={6}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setPassSheet({ open: false, user: null })}
            >
              Cancel
            </Button>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </Sheet>

      <FloatingDock
        active="users"
        items={[
          { id: 'home', label: 'Dashboard', icon: LayoutDashboard, href: '/?tab=home' },
          { id: 'mem', label: 'Members', icon: Users, href: '/?tab=mem' },
          { id: 'tr', label: 'Trainers', icon: UserCheck, href: '/?tab=tr' },
          { id: 'ex', label: 'Expenses', icon: Receipt, href: '/?tab=ex' },
          { id: 'users', label: 'Users', icon: ShieldCheck, href: '/admin/users' }
        ]}
      />
    </div>
  );
}
