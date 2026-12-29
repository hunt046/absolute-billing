'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Crown, Database, Download, FileSpreadsheet, LogOut, Moon, ShieldCheck, Sun, Upload } from 'lucide-react';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DEFAULT_CLUB } from '@/lib/club-constants';
import { FeatureGate } from '@/components/ui/feature-gate';
import { PromoOffersSettings } from '@/components/features/PromoOffersSettings';
import { compressLogoFile, PACKAGE_DURATIONS, today } from '@/lib/utils';

export function SettingsSheet({
  open,
  onClose,
  db,
  club = DEFAULT_CLUB,
  currentUser,
  storageMode,
  theme,
  onToggleTheme,
  onSaveClub,
  onSaveRates,
  onSaveOffers,
  onDownloadDemoReport,
  onRestoreBackup,
  onLogout
}) {
  const isDemoSandbox = storageMode === 'demo-sandbox';
  const [clubForm, setClubForm] = useState({
    name: DEFAULT_CLUB.name,
    subtitle: DEFAULT_CLUB.subtitle,
    receiptPrefix: DEFAULT_CLUB.receiptPrefix,
    logoUrl: DEFAULT_CLUB.logoUrl,
    phone: '',
    address: ''
  });
  const [savingClub, setSavingClub] = useState(false);
  const [rates, setRates] = useState({ 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 });
  const [copied, setCopied] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [armedRestore, setArmedRestore] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setClubForm({
      name: club?.name || DEFAULT_CLUB.name,
      subtitle: club?.subtitle || DEFAULT_CLUB.subtitle,
      receiptPrefix: club?.receiptPrefix || DEFAULT_CLUB.receiptPrefix,
      logoUrl: club?.logoUrl || DEFAULT_CLUB.logoUrl,
      phone: club?.phone || '',
      address: club?.address || ''
    });
    setRates({
      0: db.rates?.[0] || 0,
      1: db.rates?.[1] || 0,
      3: db.rates?.[3] || 0,
      6: db.rates?.[6] || 0,
      12: db.rates?.[12] || 0
    });
    setStatusMsg('');
    setArmedRestore(false);
  }, [open, db.rates, club]);

  const handleSaveClub = async (e) => {
    e.preventDefault();
    if (!onSaveClub) return;
    setSavingClub(true);
    try {
      await onSaveClub(clubForm);
      setStatusMsg('Club branding updated.');
    } catch (err) {
      setStatusMsg(err?.message || 'Unable to update club branding.');
    } finally {
      setSavingClub(false);
    }
  };

  const handleSaveRates = async (e) => {
    e.preventDefault();
    await onSaveRates(rates);
    setStatusMsg('Package rates saved.');
  };

  const handleCopyBackup = async () => {
    const json = JSON.stringify({ mem: db.mem, tr: db.tr, ex: db.ex, rates: db.rates });
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setPasteText(json);
    }
  };

  const handleDownloadBackup = () => {
    const json = JSON.stringify({ mem: db.mem, tr: db.tr, ex: db.ex, rates: db.rates }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `absolute-fitness-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restorePayload = async (rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.mem) || !Array.isArray(parsed.tr) || !Array.isArray(parsed.ex)) {
        throw new Error('Invalid format');
      }
      await onRestoreBackup(parsed);
      setPasteText('');
      setArmedRestore(false);
      setStatusMsg('Backup restored successfully.');
    } catch {
      setStatusMsg('Invalid backup file or JSON text.');
    }
  };

  const modeBadge =
    storageMode === 'mongodb' ? (
      <Badge variant="success">MongoDB Cloud Connected</Badge>
    ) : storageMode === 'demo-sandbox' ? (
      <Badge variant="brand">Live Sandbox (Browser Only)</Badge>
    ) : storageMode === 'local-file' ? (
      <Badge variant="brand">Next.js Local DB</Badge>
    ) : (
      <Badge variant="warning">Browser Local Mode</Badge>
    );

  return (
    <Sheet open={open} onClose={onClose} title="Settings & Backup">
      <div className="space-y-5">
        {/* Account & Admin Panel */}
        {currentUser && (
          <div className="space-y-2.5 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{currentUser.name}</p>
                <p className="truncate text-xs text-muted-foreground">{currentUser.email}</p>
              </div>
              <Badge variant={currentUser.role === 'admin' ? 'brand' : 'outline'}>
                {currentUser.role === 'admin' ? 'Admin' : 'Staff'}
              </Badge>
            </div>
            <div className={`grid gap-2 ${currentUser.role === 'admin' && !isDemoSandbox ? 'grid-cols-1 sm:grid-cols-3' : isDemoSandbox ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {currentUser.role === 'admin' && (
                isDemoSandbox ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full border-emerald-500/35 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                    onClick={() => {
                      onDownloadDemoReport?.();
                      onClose();
                    }}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                    Sample Excel Export
                  </Button>
                ) : (
                  <>
                    <Link
                      href="/admin/reports"
                      prefetch={false}
                      onClick={onClose}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-700 shadow-sm hover:bg-emerald-600 hover:text-white active:scale-95 dark:text-emerald-400"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                      Excel Reports
                    </Link>
                    <Link
                      href="/admin/users"
                      prefetch={false}
                      onClick={onClose}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm active:scale-95"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      Manage Users
                    </Link>
                  </>
                )
              )}
              <Button variant="outline" size="sm" className="w-full" onClick={onLogout}>
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                {isDemoSandbox ? 'Back to Website' : 'Logout'}
              </Button>
            </div>
            {currentUser?.isSuperAdmin && (
              <Link
                href="/superadmin"
                prefetch={false}
                onClick={onClose}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 text-xs font-semibold text-amber-700 shadow-sm hover:bg-amber-600 hover:text-white active:scale-95 dark:text-amber-400"
              >
                <Crown className="h-3.5 w-3.5 shrink-0" />
                Open Super Admin SaaS Console
              </Link>
            )}
          </div>
        )}

        {/* Status & Theme */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/50 p-3.5">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Database className="h-3.5 w-3.5 shrink-0" />
              Storage Status
            </div>
            {modeBadge}
          </div>
          <Button variant="outline" size="sm" className="shrink-0" onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Day Blue' : 'Night Black'}
          </Button>
        </div>

        {isDemoSandbox && (
          <p className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-700 dark:text-blue-300">
            <b>Interactive Sandbox:</b> Edit your Gym Name or Logo below to preview branded bills &amp; PDFs immediately. Everything stays safely inside your own browser.
          </p>
        )}

        {storageMode === 'browser-local' && (
          <p className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-700 dark:text-blue-300">
            Configure <b>MONGODB_URI</b> in Vercel Environment Variables to sync all data to MongoDB Cloud. Currently running in browser-local mode.
          </p>
        )}

        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {statusMsg}
          </div>
        )}

        {/* White-Label Gym Branding (Admin Only) */}
        {currentUser?.role === 'admin' && (
          <form onSubmit={handleSaveClub} className="space-y-3 rounded-2xl border border-border p-3.5">
            <h3 className="font-display text-base font-bold uppercase tracking-wide">
              Gym Branding & Logo
            </h3>
            <div className="flex items-center gap-3">
              <img
                src={clubForm.logoUrl || '/logo.jpg'}
                alt="Club Logo Preview"
                className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-primary/35"
              />
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-border bg-secondary/50 px-3 text-xs font-semibold hover:bg-secondary">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                Change Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await compressLogoFile(file);
                      setClubForm((prev) => ({ ...prev, logoUrl: dataUrl }));
                    } catch {
                      setStatusMsg('Invalid logo image file.');
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 [&>*]:min-w-0">
              <div>
                <Label>Club Name *</Label>
                <Input
                  value={clubForm.name}
                  onChange={(e) => setClubForm({ ...clubForm, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Receipt Prefix</Label>
                <Input
                  value={clubForm.receiptPrefix}
                  maxLength={6}
                  onChange={(e) => setClubForm({ ...clubForm, receiptPrefix: e.target.value.toUpperCase() })}
                  placeholder="AFC"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 [&>*]:min-w-0">
              <div>
                <Label>Tagline</Label>
                <Input
                  value={clubForm.subtitle}
                  onChange={(e) => setClubForm({ ...clubForm, subtitle: e.target.value })}
                  placeholder="Club Billing"
                />
              </div>
              <div>
                <Label>Club Phone</Label>
                <Input
                  type="tel"
                  value={clubForm.phone}
                  onChange={(e) => setClubForm({ ...clubForm, phone: e.target.value })}
                  placeholder="98XXXXXXXX"
                />
              </div>
            </div>
            <Button type="submit" size="sm" className="w-full" disabled={savingClub}>
              {savingClub ? 'Saving Branding...' : 'Save Club Branding'}
            </Button>
          </form>
        )}

        {/* Default Package Rates */}
        <form onSubmit={handleSaveRates} className="space-y-3 rounded-2xl border border-border p-3.5">
          <h3 className="font-display text-base font-bold uppercase tracking-wide">
            Default Package Rates (₹)
          </h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 [&>*]:min-w-0">
            {PACKAGE_DURATIONS.map((d) => (
              <div key={d.value}>
                <Label>{d.label}</Label>
                <Input
                  type="number"
                  min="0"
                  value={rates[d.value]}
                  onChange={(e) => setRates({ ...rates, [d.value]: Number(e.target.value || 0) })}
                />
              </div>
            ))}
          </div>
          <Button type="submit" size="sm" className="w-full">
            Save Rates
          </Button>
        </form>

        {/* Modular Add-On: Promotional Offers & Cashback (Only if toggled ON for this club) */}
        {currentUser?.role === 'admin' && onSaveOffers && (
          <FeatureGate club={club} feature="promoOffers">
            <PromoOffersSettings
              offers={db.offers || []}
              onSaveOffers={onSaveOffers}
              onStatus={setStatusMsg}
            />
          </FeatureGate>
        )}

        {/* Backup & Restore */}
        <div className="space-y-3 rounded-2xl border border-border p-3.5">
          <h3 className="font-display text-base font-bold uppercase tracking-wide">Backup & Restore</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="secondary" size="sm" className="w-full" onClick={handleDownloadBackup}>
              <Download className="h-3.5 w-3.5 shrink-0" />
              JSON Download
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={handleCopyBackup}>
              {copied ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
              {copied ? 'Copied' : 'Copy Backup'}
            </Button>
          </div>

          <div>
            <Label>Restore from JSON File</Label>
            <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/40 text-xs font-semibold hover:bg-secondary">
              <Upload className="h-3.5 w-3.5" />
              Choose JSON File
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) await restorePayload(await file.text());
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="space-y-2">
            <Textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Or paste copied backup JSON text here..."
            />
            <Button
              size="sm"
              variant={armedRestore ? 'destructive' : 'outline'}
              className="w-full"
              disabled={!pasteText.trim()}
              onClick={() => {
                if (!armedRestore) {
                  setArmedRestore(true);
                  return;
                }
                restorePayload(pasteText);
              }}
            >
              {armedRestore ? 'Replaces Existing Data — Click to Confirm' : 'Restore from Paste'}
            </Button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
