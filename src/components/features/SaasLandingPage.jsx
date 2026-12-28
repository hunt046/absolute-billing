'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Crown,
  Dumbbell,
  FileSpreadsheet,
  IndianRupee,
  MessageCircle,
  Moon,
  Printer,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { PLATFORM_BRAND } from '@/lib/club-constants';
import { useTheme } from '@/lib/use-theme';

const FEATURES = [
  {
    icon: IndianRupee,
    tag: 'PT Revenue Engine',
    title: 'Automatic PT 50/50 Split',
    desc: 'Track every Personal Training fee split 50% Gym / 50% Trainer, assign trainers on bills, and log completed PT sessions in one tap.'
  },
  {
    icon: Clock,
    tag: '1D · 1M · 3M · 6M · 1Y',
    title: '1-Day Walk-In & Plans',
    desc: 'Bill daily walk-in passes cleanly alongside monthly and annual memberships — without cluttering your renewal reminders.'
  },
  {
    icon: ClipboardList,
    tag: 'Zero Lost Leads',
    title: 'Inquiries → Active Members',
    desc: 'Capture walk-in & phone inquiries with expected start dates, send WhatsApp follow-ups, and convert to paid members in 1 click.'
  },
  {
    icon: Printer,
    tag: 'Branded Receipts',
    title: 'WhatsApp Bills & 1-Click PDF',
    desc: 'Send official digital receipts bearing your own gym name, logo, and prefix via WhatsApp PNG share or instant A4 PDF download.'
  },
  {
    icon: FileSpreadsheet,
    tag: 'CA-Ready Exports',
    title: '5-Sheet Excel (.xlsx) Reports',
    desc: 'Export Daily, Monthly, Custom Date Range, or All-Time Excel workbooks covering Summary, Collections, Expenses, Members & PT.'
  },
  {
    icon: ShieldCheck,
    tag: 'Admin + Staff Roles',
    title: 'White-Label & Role Control',
    desc: 'Reception staff handle daily billing & inquiries while only Owners access Excel Reports, Staff Logins, and Profit & Loss analytics.'
  }
];

const PREVIEW_MODES = [
  { id: 'profit', label: 'Profit & PT 50/50' },
  { id: 'bill', label: 'Branded Bill' },
  { id: 'inquiry', label: 'Inquiries & 1D' }
];

export function SaasLandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [previewMode, setPreviewMode] = useState('profit');

  const [leadForm, setLeadForm] = useState({
    name: '',
    gymName: '',
    mob: '',
    city: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [leadError, setLeadError] = useState('');
  const [submittedLead, setSubmittedLead] = useState(null);

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setLeadError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadForm)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLeadError(data.message || 'Please check your details and try again.');
        return;
      }
      setSubmittedLead(data.lead);
      setLeadForm({ name: '', gymName: '', mob: '', city: '', notes: '' });
    } catch {
      setLeadError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDirectUrl = (() => {
    const digits = String(PLATFORM_BRAND.whatsappNumber || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const text = submittedLead
      ? `Hi! I submitted a setup request on ${PLATFORM_BRAND.name}.\nGym: ${submittedLead.gymName}\nName: ${submittedLead.name}\nMobile: ${submittedLead.mob}\nPlan: ₹${PLATFORM_BRAND.annualPrice}/Year`
      : `Hi! I want a live demo of ${PLATFORM_BRAND.name} (₹${PLATFORM_BRAND.annualPrice}/Year Gym Billing App).`;
    const phone = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  })();

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background text-foreground">
      <BackgroundBeams />

      {/* Sticky Top Navbar */}
      <header className="safe-top sticky top-0 z-40 border-b border-border/75 bg-background/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 text-white shadow-[0_6px_20px_-4px_rgba(37,99,235,0.55)]">
              <Dumbbell className="h-5 w-5" strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <span className="block truncate font-display text-xl font-extrabold uppercase leading-none tracking-wider">
                {PLATFORM_BRAND.name}
              </span>
              <span className="hidden text-[10px] font-semibold uppercase tracking-widest text-primary sm:block">
                Gym Billing OS
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-primary">
              Features
            </a>
            <a href="#workflow" className="transition-colors hover:text-primary">
              How It Works
            </a>
            <a href="#pricing" className="transition-colors hover:text-primary">
              Pricing
            </a>
            <a href="#contact" className="transition-colors hover:text-primary">
              Contact
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card/85 text-muted-foreground transition-colors hover:text-primary active:scale-95"
              aria-label="Toggle day or night theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-blue-400" />
              ) : (
                <Moon className="h-4 w-4 text-blue-600" />
              )}
            </button>
            <Link
              href="/login"
              prefetch={false}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-sm transition-transform hover:bg-primary/90 active:scale-95 sm:h-10 sm:px-4 sm:text-sm"
            >
              <span>Club Login</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-20 px-4 pb-20 pt-8 sm:space-y-24 sm:px-6 sm:pt-14">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            <Badge variant="brand" className="px-3 py-1 text-[11px] uppercase tracking-widest">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Indian Gyms & PT Clubs
            </Badge>

            <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl lg:text-6xl">
              RUN YOUR ENTIRE GYM FROM{' '}
              <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-sky-400 bg-clip-text text-transparent">
                ONE SMART LEDGER.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Ditch messy paper registers and expensive ₹25k ERPs. Manage Gym & Personal Training
              50/50 splits, 1-Day passes, Walk-in Inquiries, instant WhatsApp/PDF receipts, and CA-ready
              Excel exports — branded with <b className="text-foreground">your own gym name & logo</b>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href="#contact">
                <MovingBorderButton className="h-12 px-5 text-sm">
                  <span>Start at ₹{PLATFORM_BRAND.annualPrice.toLocaleString('en-IN')}/Year</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </MovingBorderButton>
              </a>
              <Link
                href="/login"
                prefetch={false}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card/85 px-5 text-sm font-bold text-foreground shadow-sm transition-colors hover:border-primary/40 hover:text-primary active:scale-95"
              >
                Existing Gym Login
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-primary" /> Mobile + Desktop Ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> 100% Private Club Data
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5 text-amber-500" /> Live in 5 Minutes
              </span>
            </div>
          </motion.div>

          {/* Interactive Live Product Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpotlightCard className="border-blue-500/30 bg-gradient-to-br from-card via-card to-blue-500/[0.08] p-4 shadow-[0_24px_70px_-18px_rgba(37,99,235,0.28)] sm:p-5">
              {/* Mock App Top Bar */}
              <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary ring-2 ring-primary/30">
                    <Dumbbell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-extrabold uppercase leading-none tracking-wide">
                      YOUR GYM NAME HERE
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary">
                      White-Label Preview
                    </p>
                  </div>
                </div>
                <Badge variant="success">Live Demo</Badge>
              </div>

              {/* Interactive Preview Mode Switcher */}
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border/80 bg-secondary/70 p-1">
                {PREVIEW_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
                      previewMode === m.id
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Preview Stage */}
              <div className="mt-4 space-y-3">
                {previewMode === 'profit' && (
                  <>
                    <div className="rounded-2xl border border-blue-500/20 bg-background/85 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          Monthly Net Balance
                        </span>
                        <Badge variant="success">
                          <TrendingUp className="h-3 w-3" /> Profit
                        </Badge>
                      </div>
                      <p className="mt-1 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                        ₹84,500
                      </p>
                      <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>
                          Gym (100%): <b className="font-mono text-foreground">₹64,500</b>
                        </span>
                        <span>
                          PT Gym (50%): <b className="font-mono text-emerald-600 dark:text-emerald-400">₹20,000</b>
                        </span>
                        <span>
                          Trainer (50%): <b className="font-mono text-primary">₹20,000</b>
                        </span>
                      </div>
                      <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-secondary">
                        <div className="w-[62%] bg-primary" />
                        <div className="w-[19%] bg-emerald-500" />
                        <div className="flex-1 bg-sky-400" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5">
                        <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Total Cash</p>
                        <p className="mt-0.5 font-mono text-sm font-bold">₹1,04,500</p>
                      </div>
                      <div className="rounded-xl border border-sky-500/25 bg-sky-500/[0.06] p-2.5">
                        <p className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">PT Gross</p>
                        <p className="mt-0.5 font-mono text-sm font-bold">₹40,000</p>
                      </div>
                      <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-2.5">
                        <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">Inquiries</p>
                        <p className="mt-0.5 font-mono text-sm font-bold">14 Open</p>
                      </div>
                    </div>
                  </>
                )}

                {previewMode === 'bill' && (
                  <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white text-slate-900 shadow-sm">
                    <div className="flex items-center justify-between bg-gradient-to-r from-blue-900 to-blue-600 px-4 py-3 text-white">
                      <div>
                        <p className="font-display text-base font-extrabold uppercase tracking-wide">
                          YOUR GYM NAME
                        </p>
                        <p className="font-mono text-[10px] text-blue-100">YGN-04821A · Official Bill</p>
                      </div>
                      <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold">
                        PAID IN FULL
                      </span>
                    </div>
                    <div className="space-y-2.5 p-3.5 text-xs">
                      <div className="flex justify-between">
                        <div>
                          <p className="font-bold">Rohit Sharma</p>
                          <p className="text-[11px] text-blue-700 font-semibold">
                            Allocated Trainer: Akash Patil
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">PT · 3 Months</p>
                          <p className="font-mono text-[11px] text-slate-500">Sessions: 4/36</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center">
                        <div>
                          <p className="text-[10px] text-slate-500">Fee</p>
                          <p className="font-mono font-bold">₹12,000</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-emerald-700">Paid</p>
                          <p className="font-mono font-bold text-emerald-700">₹12,000</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500">Share</p>
                          <p className="font-mono font-bold text-blue-700">50/50</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {previewMode === 'inquiry' && (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl border border-border/80 bg-background/85 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">Sneha Kulkarni</p>
                          <p className="text-[11px] text-muted-foreground">
                            Inquiry · Gym · 6 Months · Starts Today
                          </p>
                        </div>
                        <Badge variant="warning">Starts Today</Badge>
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <span className="inline-flex h-8 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-primary-foreground">
                          Convert to Member
                        </span>
                        <span className="inline-flex h-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          WhatsApp Follow-up
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border/80 bg-background/85 p-3.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold">Arjun Verma · Gym · 1D</p>
                          <p className="text-[11px] text-muted-foreground">
                            1-Day Admission · Paid ₹150 Cash
                          </p>
                        </div>
                        <Badge variant="brand">1-Day Pass</Badge>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </SpotlightCard>
          </motion.div>
        </section>

        {/* BENTO FEATURES */}
        <section id="features" className="space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <Badge variant="brand">Everything Your Front Desk Needs</Badge>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
              BUILT FOR REAL GYM ACCOUNTING & GROWTH
            </h2>
            <p className="text-sm text-muted-foreground">
              No bloated enterprise clutter — every button solves a real daily gym workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className="group border-border/90 bg-card/85 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold uppercase tracking-wide">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.desc}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="workflow" className="scroll-mt-20">
          <div className="rounded-3xl border border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/[0.06] p-6 sm:p-8">
            <div className="max-w-xl space-y-1.5">
              <Badge variant="brand">Fast Onboarding</Badge>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide">
                GO LIVE IN 3 SIMPLE STEPS
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  step: '01',
                  icon: MessageCircle,
                  title: 'Submit Your Gym Details',
                  body: 'Share your Gym Name, Logo, and Owner Email via the inquiry form below.'
                },
                {
                  step: '02',
                  icon: UserCheck,
                  title: 'We Activate Your Portal',
                  body: 'Your isolated white-label club account & owner login are created with ₹4,999/year plan.'
                },
                {
                  step: '03',
                  icon: BarChart3,
                  title: 'Bill & Track Everything',
                  body: 'Add staff accounts, migrate active members, and send branded bills right from your phone.'
                }
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="rounded-2xl border border-border/80 bg-background/75 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-primary">STEP {s.step}</span>
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold uppercase tracking-wide">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING + CONTACT LEAD CAPTURE */}
        <section
          id="pricing"
          className="grid grid-cols-1 items-start gap-6 scroll-mt-20 lg:grid-cols-[0.95fr_1.05fr]"
        >
          {/* Single Transparent Annual Plan */}
          <SpotlightCard className="border-blue-500/35 bg-gradient-to-br from-card via-card to-blue-600/[0.1] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="brand" className="px-3 py-1 text-[11px] uppercase tracking-wider">
                All-Inclusive Annual License
              </Badge>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                ~₹14 / Day
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-2">
              <span className="font-display text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl">
                ₹{PLATFORM_BRAND.annualPrice.toLocaleString('en-IN')}
              </span>
              <span className="text-sm font-semibold text-muted-foreground">/ year</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Zero per-member charges. Zero hidden monthly fees. Full white-label branding included.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm">
              {[
                'Your Gym Name, Circular Logo & Custom Receipt Prefix',
                'Unlimited Members, Inquiries, Trainers & Expenses',
                '1-Day Walk-In Pass + 1M / 3M / 6M / 1Y Packages',
                'Personal Training 50/50 Split & Session Counter',
                'WhatsApp Printed Bill Share & 1-Click PDF Downloads',
                'Daily, Monthly, Custom & All-Time Excel (.xlsx) Exports',
                'Admin + Unlimited Staff Logins with Role Isolation',
                'Free Day-1 Excel Member Import Assistance'
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-xs sm:text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          {/* Contact / Buy Plan Form */}
          <Card id="contact" className="border-border/90 bg-card/90 scroll-mt-20">
            <CardContent className="space-y-4 p-6 sm:p-8">
              <div>
                <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                  Request Setup or Live Demo
                </Badge>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide">
                  GET YOUR GYM ONBOARDED
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Leave your details and our team will activate your white-label portal right away.
                </p>
              </div>

              {submittedLead ? (
                <div className="space-y-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5">
                  <div className="flex items-center gap-2 text-base font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>Request Received for {submittedLead.gymName}!</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Thank you, <b>{submittedLead.name}</b>. We will reach out on{' '}
                    <b className="font-mono text-foreground">{submittedLead.mob}</b> shortly to activate your
                    ₹{PLATFORM_BRAND.annualPrice.toLocaleString('en-IN')}/year portal.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {whatsappDirectUrl && (
                      <a
                        href={whatsappDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Chat on WhatsApp Now
                      </a>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSubmittedLead(null)}
                    >
                      Submit Another Request
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3.5">
                  {leadError && (
                    <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">
                      {leadError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
                    <div>
                      <Label htmlFor="lead-name">Your Full Name *</Label>
                      <Input
                        id="lead-name"
                        value={leadForm.name}
                        onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                        placeholder="e.g. Rahul Deshmukh"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="lead-mob">WhatsApp / Mobile *</Label>
                      <Input
                        id="lead-mob"
                        type="tel"
                        value={leadForm.mob}
                        onChange={(e) => setLeadForm({ ...leadForm, mob: e.target.value })}
                        placeholder="98XXXXXXXX"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
                    <div>
                      <Label htmlFor="lead-gym">Gym / Club Name *</Label>
                      <Input
                        id="lead-gym"
                        value={leadForm.gymName}
                        onChange={(e) => setLeadForm({ ...leadForm, gymName: e.target.value })}
                        placeholder="e.g. Titan Fitness Club"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="lead-city">City</Label>
                      <Input
                        id="lead-city"
                        value={leadForm.city}
                        onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                        placeholder="e.g. Pune / Nashik"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="lead-notes">Message (Optional)</Label>
                    <Textarea
                      id="lead-notes"
                      className="min-h-[68px]"
                      value={leadForm.notes}
                      onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                      placeholder="Approx member count or preferred callback time..."
                    />
                  </div>

                  <MovingBorderButton
                    type="submit"
                    containerClassName="w-full"
                    className="h-12 w-full text-sm tracking-wide"
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span>
                      {submitting
                        ? 'Submitting Request...'
                        : `Request ₹${PLATFORM_BRAND.annualPrice.toLocaleString('en-IN')}/Yr Plan`}
                    </span>
                  </MovingBorderButton>

                  {whatsappDirectUrl && (
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-xs font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      Or Message Directly on WhatsApp
                    </a>
                  )}
                </form>
              )}
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="relative z-10 border-t border-border/80 bg-card/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Dumbbell className="h-4 w-4 text-primary" />
            <span>{PLATFORM_BRAND.name}</span>
            <span className="text-muted-foreground">· {PLATFORM_BRAND.tagline}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" prefetch={false} className="font-semibold text-primary hover:underline">
              Club Sign-In
            </Link>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
