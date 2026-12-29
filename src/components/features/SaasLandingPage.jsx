'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Crown,
  Dumbbell,
  FileSpreadsheet,
  Flame,
  IndianRupee,
  MessageCircle,
  Moon,
  Play,
  PlayCircle,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  UserCheck,
  Zap
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { HeroGlassShatter } from '@/components/features/HeroGlassShatter';
import { SunsetParallax, SunsetReveal, SunsetScrollLayer } from '@/components/features/SunsetScrollLayer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { PLATFORM_BRAND, PLATFORM_FAQS } from '@/lib/club-constants';
import { trackFitLedgerMetric } from '@/lib/metrics';
import { useTheme } from '@/lib/use-theme';

const FEATURES = [
  {
    icon: IndianRupee,
    tag: 'PT 50/50 Engine',
    title: 'Auto Gym & Trainer Split',
    desc: 'Every Personal Training payment splits 50% Gym / 50% Trainer automatically, allocates the trainer on the receipt, and tracks completed PT sessions.'
  },
  {
    icon: Clock,
    tag: '1D · 1M · 3M · 6M · 1Y',
    title: '1-Day Passes & Plans',
    desc: 'Bill daily trial & walk-in athletes cleanly alongside monthly, quarterly, and annual plans — without polluting renewal reminders.'
  },
  {
    icon: ClipboardList,
    tag: 'Zero Lost Leads',
    title: 'Walk-In Inquiries -> Members',
    desc: 'Save every trial inquiry with planned start date, follow up directly on WhatsApp, and convert them to active members in 1 tap.'
  },
  {
    icon: Printer,
    tag: 'Your Club Identity',
    title: 'WhatsApp Bills & 1-Click PDF',
    desc: 'Deliver crisp official bills carrying your gym logo, club name, and receipt prefix via WhatsApp PNG share or instant PDF download.'
  },
  {
    icon: FileSpreadsheet,
    tag: 'CA-Ready Books',
    title: '5-Sheet Excel (.xlsx) Reports',
    desc: 'Download Daily, Monthly, Custom Date, or All-Time Excel workbooks with Summary, Collections, Expenses, Members & PT tabs.'
  },
  {
    icon: ShieldCheck,
    tag: 'Owner + Staff Roles',
    title: 'Strict Club & Role Isolation',
    desc: 'Front-desk staff manage admissions & collections while only Owners view Revenue Analytics, Staff Logins, and Excel Reports.'
  }
];

const GYM_SLOGANS = [
  { icon: Dumbbell, text: 'Built For Iron' },
  { icon: Flame, text: 'No Paper Chaos' },
  { icon: Trophy, text: '50/50 PT Split' },
  { icon: Zap, text: '15s Desk Billing' }
];

const PREVIEW_MODES = [
  { id: 'profit', label: 'PT 50/50' },
  { id: 'bill', label: 'Gym Bill' },
  { id: 'inquiry', label: 'Inquiries' }
];

const WALKTHROUGH_CHAPTERS = [
  {
    id: 'dash',
    time: 0.5,
    label: '00:00',
    title: 'Live Monthly Profit & Dues',
    desc: 'Instant net balance, collections & PT pool tracking'
  },
  {
    id: 'pt',
    time: 9.5,
    label: '00:09',
    title: 'Add PT Member & Auto 50/50',
    desc: 'Splits ₹12,000 -> Gym ₹6,000 · Trainer ₹6,000 automatically'
  },
  {
    id: 'bill',
    time: 14.8,
    label: '00:15',
    title: '1-Tap Official WhatsApp Bill',
    desc: 'Branded club header, Paid badge & instant receipt PDF/PNG'
  },
  {
    id: 'trainer',
    time: 18.6,
    label: '00:18',
    title: 'Auto-Updated Trainer Ledger',
    desc: 'Every assigned PT payment updates coach shares in real time'
  }
];

export function SaasLandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [previewMode, setPreviewMode] = useState('profit');
  const videoRef = useRef(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);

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

  useEffect(() => {
    trackFitLedgerMetric('view');
  }, []);

  const activeChapterId = (() => {
    let active = WALKTHROUGH_CHAPTERS[0].id;
    for (const ch of WALKTHROUGH_CHAPTERS) {
      if (videoTime >= ch.time - 0.25) active = ch.id;
    }
    return active;
  })();

  const handlePlayWalkthrough = (startAt) => {
    const vid = videoRef.current;
    if (!vid) return;
    if (typeof startAt === 'number') {
      vid.currentTime = startAt;
      setVideoTime(startAt);
    }
    const playPromise = vid.play();
    if (playPromise?.catch) playPromise.catch(() => {});
    setVideoPlaying(true);
    trackFitLedgerMetric('demo');
  };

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
      trackFitLedgerMetric('signup');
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
      ? `Hi! I submitted a setup request on ${PLATFORM_BRAND.name}.\nGym: ${submittedLead.gymName}\nName: ${submittedLead.name}\nMobile: ${submittedLead.mob}\nPlan: ₹${PLATFORM_BRAND.monthlyPrice}/Month`
      : `Hi! I want a live demo of ${PLATFORM_BRAND.name} (₹${PLATFORM_BRAND.monthlyPrice}/Month Gym Billing App).`;
    const phone = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  })();

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background text-foreground">
      <BackgroundBeams />
      <SunsetScrollLayer />
      <HeroGlassShatter />

      {/* Sticky Top Navbar */}
      <header className="safe-top sticky top-0 z-40 border-b border-border/75 bg-background/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-slate-950 ring-2 ring-primary/30 shadow-[0_6px_20px_-4px_rgba(37,99,235,0.55)] sm:h-10 sm:w-10 sm:rounded-2xl">
              <img
                src={PLATFORM_BRAND.logoUrl}
                alt={`${PLATFORM_BRAND.name} Logo`}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="block truncate font-display text-lg font-extrabold uppercase leading-none tracking-wider sm:text-xl">
                {PLATFORM_BRAND.name}
              </span>
              <span className="block truncate text-[9px] font-bold uppercase tracking-[0.18em] text-primary sm:text-[10px]">
                Gym Operating System
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:flex">
            <a href="#demo-video" className="transition-colors hover:text-primary">
              23s Video
            </a>
            <a href="#showcase" className="transition-colors hover:text-primary">
              Built For Gyms
            </a>
            <a href="#features" className="transition-colors hover:text-primary">
              Features
            </a>
            <a
              href="#pricing"
              onClick={() => trackFitLedgerMetric('pricing_click')}
              className="transition-colors hover:text-primary"
            >
              ₹{PLATFORM_BRAND.monthlyPrice}/Mo Plan
            </a>
            <a href="#faq" className="transition-colors hover:text-primary">
              FAQ
            </a>
            <a href="#contact" className="transition-colors hover:text-primary">
              Get Started
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card/90 text-muted-foreground transition-colors hover:text-primary active:scale-95"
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
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm transition-transform hover:bg-primary/90 active:scale-95 sm:h-10 sm:px-4 sm:text-sm"
            >
              <span>Club Login</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-12 px-3.5 pb-16 pt-4 sm:space-y-20 sm:px-6 sm:pb-20 sm:pt-8">
        {/* HERO SECTION WITH CINEMATIC GYM BACKDROP */}
        <section className="relative overflow-hidden rounded-[26px] border border-blue-500/25 bg-slate-950 text-white shadow-[0_28px_80px_-24px_rgba(15,23,42,0.75)] sm:rounded-[32px]">
          {/* Bespoke Local Architectural Gym Photo with Smooth Parallax */}
          <SunsetParallax offset={22} className="absolute inset-0 overflow-hidden">
            <img
              src="/images/hero-gym.jpg"
              alt="Luxury strength club gym floor with squat racks and cobalt lighting"
              loading="eager"
              className="h-full w-full scale-[1.08] object-cover object-center opacity-55 sm:opacity-65"
            />
          </SunsetParallax>
          {/* Rich Contrast & Cobalt-Amber Sunset Edge Vignette */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/75 to-blue-950/60" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-5 sm:p-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:p-11">
            {/* Hero Left: Heavy Athletic Headline & Slogans */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0 space-y-4 sm:space-y-5"
            >
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-blue-400/35 bg-blue-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200 sm:text-[11px]">
                <Flame className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>White-Label Gym &amp; PT Software</span>
              </div>

              <h1 className="font-display text-[2.35rem] font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                HEAVY IRON ON THE FLOOR.{' '}
                <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  RAZOR-SHARP LEDGER IN HAND.
                </span>
              </h1>

              <p className="font-display text-base font-bold uppercase tracking-wider text-sky-300 sm:text-lg">
                &ldquo;Train Members Hard. Track Every Rupee Effortlessly.&rdquo;
              </p>

              <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm sm:leading-relaxed">
                Built specifically for strength clubs, fitness studios & personal training gyms. Automate
                Gym + PT 50/50 trainer splits, 1-Day walk-ins, Inquiry follow-ups, WhatsApp bills & CA Excel
                reports — 100% branded under <b className="text-white">your own gym name and logo</b>.
              </p>

              {/* Mobile-First Full-Width CTA Group */}
              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link
                  href="/demo"
                  prefetch={false}
                  onClick={() => trackFitLedgerMetric('demo')}
                  className="w-full sm:w-auto"
                >
                  <MovingBorderButton
                    containerClassName="w-full sm:w-auto"
                    className="h-12 w-full px-5 text-sm sm:w-auto"
                  >
                    <PlayCircle className="h-4 w-4 shrink-0" />
                    <span>Try Free Demo (No Login)</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </MovingBorderButton>
                </Link>
                <a
                  href="#contact"
                  onClick={() => trackFitLedgerMetric('pricing_click')}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-blue-600/30 px-5 text-sm font-bold text-white backdrop-blur-md transition-colors hover:border-sky-300 hover:bg-blue-600/45 active:scale-95 sm:w-auto"
                >
                  <Dumbbell className="h-4 w-4 shrink-0" />
                  <span>Start at ₹{PLATFORM_BRAND.monthlyPrice}/Mo</span>
                </a>
                <Link
                  href="/login"
                  prefetch={false}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-bold text-white backdrop-blur-md transition-colors hover:border-sky-400/60 hover:bg-white/15 active:scale-95 sm:w-auto"
                >
                  Existing Gym Login
                </Link>
              </div>

              {/* Compact Trust Strip */}
              <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-medium text-slate-300 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2 sm:text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 shrink-0 text-sky-400" /> Mobile App Feel
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> Private Club Vault
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-400" /> PT 50/50 Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 shrink-0 text-sky-300" /> Zero Per-Member Fee
                </span>
              </div>
            </motion.div>

            {/* Hero Right: Live Interactive Gym Billing Console */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0"
            >
              <SpotlightCard className="border-white/15 bg-card/95 p-3.5 text-foreground shadow-2xl backdrop-blur-xl sm:p-5">
                {/* Mock App Top Bar */}
                <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary ring-2 ring-primary/30">
                      <Dumbbell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-extrabold uppercase leading-none tracking-wide">
                        YOUR GYM NAME HERE
                      </p>
                      <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-widest text-primary">
                        Live App Preview
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/demo"
                    prefetch={false}
                    onClick={() => trackFitLedgerMetric('demo')}
                    className="shrink-0"
                  >
                    <Badge variant="success" className="cursor-pointer transition-transform hover:scale-105">
                      Open Full Demo →
                    </Badge>
                  </Link>
                </div>

                {/* Interactive Preview Mode Switcher */}
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border/80 bg-secondary/70 p-1">
                  {PREVIEW_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPreviewMode(m.id);
                        trackFitLedgerMetric('demo');
                      }}
                      className={`truncate rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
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
                <div className="mt-3.5 space-y-2.5">
                  {previewMode === 'profit' && (
                    <>
                      <div className="rounded-2xl border border-blue-500/20 bg-background/90 p-3.5 sm:p-4">
                        <div className="flex items-center justify-between gap-2">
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
                        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[10px] text-muted-foreground sm:text-[11px]">
                          <div className="truncate">
                            Gym: <b className="font-mono text-foreground">₹64.5k</b>
                          </div>
                          <div className="truncate text-center">
                            PT Club: <b className="font-mono text-emerald-600 dark:text-emerald-400">₹20k</b>
                          </div>
                          <div className="truncate text-right">
                            Coach: <b className="font-mono text-primary">₹20k</b>
                          </div>
                        </div>
                        <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-secondary">
                          <div className="w-[62%] bg-primary" />
                          <div className="w-[19%] bg-emerald-500" />
                          <div className="flex-1 bg-sky-400" />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-2.5">
                          <p className="truncate text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Cash In
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs font-bold sm:text-sm">₹1,04,500</p>
                        </div>
                        <div className="rounded-xl border border-sky-500/25 bg-sky-500/[0.07] p-2.5">
                          <p className="truncate text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                            PT Pool
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs font-bold sm:text-sm">₹40,000</p>
                        </div>
                        <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.07] p-2.5">
                          <p className="truncate text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            Inquiries
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs font-bold sm:text-sm">14 Hot</p>
                        </div>
                      </div>
                    </>
                  )}

                  {previewMode === 'bill' && (
                    <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white text-slate-900 shadow-sm">
                      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-blue-900 to-blue-600 px-3.5 py-3 text-white">
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-extrabold uppercase tracking-wide">
                            YOUR GYM NAME
                          </p>
                          <p className="truncate font-mono text-[10px] text-blue-100">
                            YGN-04821A · Official Member Bill
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold">
                          PAID IN FULL
                        </span>
                      </div>
                      <div className="space-y-2.5 p-3.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-bold">Rohit Sharma</p>
                            <p className="truncate text-[11px] font-semibold text-blue-700">
                              Trainer: Akash Patil
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-semibold">PT · 3 Months</p>
                            <p className="font-mono text-[11px] text-slate-500">Sessions: 4/36</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center">
                          <div>
                            <p className="text-[10px] text-slate-500">Total Fee</p>
                            <p className="font-mono font-bold">₹12,000</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-emerald-700">Collected</p>
                            <p className="font-mono font-bold text-emerald-700">₹12,000</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500">PT Split</p>
                            <p className="font-mono font-bold text-blue-700">50/50</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewMode === 'inquiry' && (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl border border-border/80 bg-background/90 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">Sneha Kulkarni</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              Trial Inquiry · 6M Strength Plan
                            </p>
                          </div>
                          <Badge variant="warning" className="shrink-0">
                            Starts Today
                          </Badge>
                        </div>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <span className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-2 text-[11px] font-bold text-primary-foreground">
                            Convert to Member
                          </span>
                          <span className="inline-flex h-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            WhatsApp Ping
                          </span>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-border/80 bg-background/90 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">Arjun Verma · 1D</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              1-Day Walk-In · Paid ₹150 Cash
                            </p>
                          </div>
                          <Badge variant="brand" className="shrink-0">
                            1-Day Pass
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </SpotlightCard>
            </motion.div>
          </div>
        </section>

        {/* GYM SLOGAN RIBBON */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {GYM_SLOGANS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <SunsetReveal key={item.text} delay={idx * 0.06} y={14}>
                <div className="flex h-full items-center gap-2.5 rounded-2xl border border-border/85 bg-card/85 px-3.5 py-3 shadow-sm backdrop-blur-sm transition-colors hover:border-amber-500/35">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                  </div>
                  <span className="font-display text-[13px] font-extrabold uppercase leading-tight tracking-wide sm:text-base">
                    {item.text}
                  </span>
                </div>
              </SunsetReveal>
            );
          })}
        </section>

        {/* INTERACTIVE 23-SECOND LIVE APP WALKTHROUGH VIDEO */}
        <SunsetReveal y={24}>
        <section
          id="demo-video"
          className="relative overflow-hidden rounded-[26px] border border-blue-500/30 bg-gradient-to-br from-slate-950 via-[#0d142c] to-[#17122b] p-5 text-white shadow-[0_24px_70px_-24px_rgba(37,99,235,0.45)] scroll-mt-20 sm:rounded-[32px] sm:p-8 lg:p-10"
        >
          <div className="pointer-events-none absolute -left-24 top-12 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 -top-12 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
            {/* Left: Real Capture Explanation + Clickable Timestamps */}
            <div className="min-w-0 space-y-5">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300 sm:text-[11px]">
                  <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
                  23-Second Live Product Walkthrough
                </span>
                <h2 className="font-display text-3xl font-extrabold uppercase leading-[0.96] tracking-wide sm:text-4xl lg:text-[2.6rem]">
                  WATCH HOW YOUR GYM RUNS{' '}
                  <span className="text-sky-400">IN 23 SECONDS</span>
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Real screen capture recorded directly inside our FitLedger mobile sandbox — tap any
                  step below to jump straight to that feature in action.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {WALKTHROUGH_CHAPTERS.map((ch) => {
                  const isActive = activeChapterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handlePlayWalkthrough(ch.time)}
                      className={`group rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                        isActive
                          ? 'border-sky-400/70 bg-blue-600/25 shadow-[0_8px_24px_-8px_rgba(56,189,248,0.45)]'
                          : 'border-white/12 bg-white/[0.04] hover:border-sky-400/40 hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                            isActive
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-white/10 text-sky-300 group-hover:bg-sky-400/20'
                          }`}
                        >
                          {ch.label}
                        </span>
                        <Play className="h-3.5 w-3.5 text-sky-400 opacity-80 transition-transform group-hover:translate-x-0.5" />
                      </div>
                      <p className="mt-2 font-display text-base font-bold uppercase tracking-wide text-white">
                        {ch.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{ch.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/demo"
                  prefetch={false}
                  onClick={() => trackFitLedgerMetric('demo')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition-transform hover:brightness-110 active:scale-95 sm:text-sm"
                >
                  <span>Try This Live App Now</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
                <button
                  type="button"
                  onClick={() => handlePlayWalkthrough(0)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-slate-100 transition-colors hover:bg-white/15 active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>Replay from Start</span>
                </button>
              </div>
            </div>

            {/* Right: Crisp Centered 9:16 Showcase Player */}
            <div className="flex flex-col items-center">
              <div className="relative w-full max-w-[300px] sm:max-w-[330px]">
                <div className="pointer-events-none absolute -inset-4 rounded-[36px] bg-blue-500/25 blur-2xl" />
                <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[28px] border border-sky-400/35 bg-slate-950 shadow-[0_28px_60px_-15px_rgba(0,0,0,0.9)]">
                  <video
                    ref={videoRef}
                    src="/videos/fitledger-walkthrough.mp4"
                    poster="/videos/fitledger-walkthrough-poster.jpg"
                    controls={videoPlaying}
                    playsInline
                    preload="metadata"
                    onPlay={() => setVideoPlaying(true)}
                    onPause={() => setVideoPlaying(false)}
                    onEnded={() => setVideoPlaying(false)}
                    onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime || 0)}
                    className="h-full w-full object-cover"
                  />

                  {!videoPlaying && (
                    <button
                      type="button"
                      onClick={() => handlePlayWalkthrough()}
                      aria-label="Play 23-second FitLedger walkthrough video"
                      className="group absolute inset-0 flex flex-col items-center justify-center bg-slate-950/30 transition-colors hover:bg-slate-950/20"
                    >
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/80 bg-blue-600/90 text-white shadow-[0_0_35px_rgba(37,99,235,0.85)] backdrop-blur-md transition-transform group-hover:scale-110 group-active:scale-95">
                        <Play className="ml-1 h-7 w-7 fill-white" />
                      </span>
                      <span className="mt-3 rounded-full border border-white/25 bg-slate-950/85 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-200 backdrop-blur-md">
                        Play 23s Live Demo
                      </span>
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-center font-mono text-[11px] text-slate-400">
                Sample Club: IRON PULSE FITNESS · 0% Dummy Mockups
              </p>
            </div>
          </div>
        </section>
        </SunsetReveal>

        {/* PHOTO-BACKED GYM FLOOR SHOWCASE */}
        <section id="showcase" className="space-y-6 scroll-mt-20 sm:space-y-8">
          <SunsetReveal y={18}>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="max-w-2xl space-y-2">
                <Badge variant="brand">
                  <Activity className="h-3.5 w-3.5" />
                  Designed Around Real Gym Operations
                </Badge>
                <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide sm:text-4xl">
                  NO MORE GUESSWORK BETWEEN{' '}
                  <span className="text-primary">REPS, TRAINERS & RECEIPTS</span>
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Every card, filter, and bill was refined directly inside an active Indian fitness club.
              </p>
            </div>
          </SunsetReveal>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Showcase Card 1: Personal Training */}
            <SunsetReveal delay={0.05} y={24}>
              <div className="group relative h-full overflow-hidden rounded-3xl border border-border/90 bg-slate-950 text-white shadow-lg">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SunsetParallax offset={16} className="h-full w-full">
                    <img
                      src="/images/pt-coaching.jpg"
                      alt="Personal trainer coaching a strength club member during incline dumbbell press"
                      loading="lazy"
                      className="h-full w-full scale-[1.09] object-cover object-center transition-transform duration-500 group-hover:scale-[1.12]"
                    />
                  </SunsetParallax>
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                  <div className="absolute left-4 top-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md">
                      <Trophy className="h-3 w-3" /> Personal Training Engine
                    </span>
                  </div>
                </div>
                <div className="space-y-2 p-5 sm:p-6">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                    &ldquo;Coaches Coach. Software Splits The 50/50.&rdquo;
                  </p>
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide">
                    TRAINER ALLOCATION & SESSION TRACKING
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    Assign a personal trainer right inside the member profile, display their name on every
                    printed receipt, track PT session counts (0/24), and know exact Gym vs Trainer payouts
                    instantly.
                  </p>
                </div>
              </div>
            </SunsetReveal>

            {/* Showcase Card 2: Reception & Turf */}
            <SunsetReveal delay={0.14} y={24}>
              <div className="group relative h-full overflow-hidden rounded-3xl border border-border/90 bg-card shadow-lg">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SunsetParallax offset={16} className="h-full w-full">
                    <img
                      src="/images/club-floor.jpg"
                      alt="Modern gym front desk check-in counter and green turf training zone"
                      loading="lazy"
                      className="h-full w-full scale-[1.09] object-cover object-center transition-transform duration-500 group-hover:scale-[1.12]"
                    />
                  </SunsetParallax>
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                  <div className="absolute left-4 top-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-sky-300 ring-1 ring-white/20 backdrop-blur-md">
                      <Dumbbell className="h-3 w-3" /> Front-Desk Speed
                    </span>
                  </div>
                </div>
                <div className="space-y-2 p-5 sm:p-6">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                    &ldquo;First Impressions Happen At The Desk.&rdquo;
                  </p>
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-foreground">
                    WALK-IN INQUIRIES, 1-DAY PASSES & BILLS
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    Capture DOB, address & emergency contacts, issue 1-Day trial admissions or annual packages
                    in seconds, and send crisp WhatsApp image receipts under your gym&apos;s own logo.
                  </p>
                </div>
              </div>
            </SunsetReveal>
          </div>
        </section>

        {/* BENTO FEATURES */}
        <section id="features" className="space-y-6 scroll-mt-20 sm:space-y-8">
          <SunsetReveal y={18}>
            <div className="max-w-2xl space-y-2">
              <Badge variant="brand">
                <Sparkles className="h-3.5 w-3.5" /> Everything Your Club Needs
              </Badge>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
                BUILT FOR SERIOUS GYM OWNERS
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Clean mobile-first interface your reception staff master in 5 minutes — zero training manual needed.
              </p>
            </div>
          </SunsetReveal>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {FEATURES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <SunsetReveal key={item.title} delay={(idx % 3) * 0.07} y={18}>
                  <Card className="group h-full border-border/90 bg-card/90 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-amber-500/40 hover:shadow-lg">
                    <CardContent className="space-y-3 p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="truncate rounded-full border border-border bg-secondary/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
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
                </SunsetReveal>
              );
            })}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="workflow" className="scroll-mt-20">
          <SunsetReveal y={22}>
            <div className="rounded-3xl border border-blue-500/25 bg-gradient-to-br from-card via-card to-blue-500/[0.06] p-5 backdrop-blur-sm sm:p-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <Badge variant="brand">Fast Onboarding</Badge>
                <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide">
                  GO LIVE BEFORE YOUR EVENING BATCH
                </h2>
              </div>
              <p className="font-display text-sm font-bold uppercase tracking-wider text-primary">
                &ldquo;Same Day Launch. Zero Server Setup.&rdquo;
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3 md:gap-4">
              {[
                {
                  step: '01',
                  icon: MessageCircle,
                  title: 'Share Club Details',
                  body: 'Send your Gym Name, Logo & Owner Email via the inquiry form below.'
                },
                {
                  step: '02',
                  icon: UserCheck,
                  title: 'White-Label Portal Ready',
                  body: `We configure your private club workspace and activate your ₹${PLATFORM_BRAND.monthlyPrice}/month license.`
                },
                {
                  step: '03',
                  icon: BarChart3,
                  title: 'Bill From Any Phone',
                  body: 'Add trainers, manage staff logins, collect fees & send branded receipts immediately.'
                }
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="rounded-2xl border border-border/80 bg-background/80 p-4"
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
          </SunsetReveal>
        </section>

        {/* PRICING + CONTACT LEAD CAPTURE */}
        <SunsetReveal y={22}>
        <section
          id="pricing"
          className="grid grid-cols-1 items-start gap-5 scroll-mt-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6"
        >
          {/* Single Transparent Annual Plan */}
          <SpotlightCard className="border-blue-500/35 bg-gradient-to-br from-card via-card to-blue-600/[0.1] p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="brand" className="px-3 py-1 text-[11px] uppercase tracking-wider">
                All-Inclusive Monthly Plan
              </Badge>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                ~₹13 / Day · Zero Extra Cost
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2 sm:mt-5">
              <span className="font-display text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl">
                ₹{PLATFORM_BRAND.monthlyPrice}
              </span>
              <span className="text-sm font-semibold text-muted-foreground">/ month</span>
            </div>

            <p className="mt-2 font-display text-sm font-bold uppercase tracking-wider text-primary">
              &ldquo;Less Than Half One Member&apos;s Fee. Zero Extra Charges.&rdquo;
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              All-inclusive pricing — no per-member tax, no setup fee, and no hidden renewals.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm">
              {[
                'Your Gym Name, Circular Logo & Custom Bill Prefix',
                'Unlimited Members, Inquiries, Trainers & Expenses',
                '1-Day Walk-In Pass + 1M / 3M / 6M / 1Y Plans',
                'Personal Training 50/50 Split & Session Counter',
                'WhatsApp Printed Bill Share & 1-Click A4 PDF Downloads',
                'Daily, Monthly, Custom & All-Time Excel (.xlsx) Exports',
                'Owner + Unlimited Staff Logins with Strict Role Isolation',
                'Day-Night Blue/Obsidian UI Built For Phone & Counter'
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-xs sm:text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          {/* Contact / Buy Plan Form */}
          <Card id="contact" className="border-border/90 bg-card/95 scroll-mt-20">
            <CardContent className="space-y-4 p-5 sm:p-8">
              <div>
                <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                  Book Live Demo Or Activation
                </Badge>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide">
                  LAUNCH YOUR GYM PORTAL
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Drop your club details — we&apos;ll set up your branded portal cleanly with zero hassle.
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
                    ₹{PLATFORM_BRAND.monthlyPrice}/month portal.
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
                        placeholder="e.g. Titan Strength Club"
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
                      placeholder="Approx active members or preferred demo time..."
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
                        : `Start FitLedger · ₹${PLATFORM_BRAND.monthlyPrice}/Mo`}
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
        </SunsetReveal>

        {/* FREQUENTLY ASKED QUESTIONS (Matches FAQPage JSON-LD) */}
        <section id="faq" className="space-y-5 scroll-mt-20">
          <div className="max-w-2xl space-y-1.5">
            <Badge variant="brand">Common Questions</Badge>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
              FREQUENTLY ASKED QUESTIONS
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {PLATFORM_FAQS.map((item) => (
              <details
                key={item.q}
                open
                className="group rounded-2xl border border-border/85 bg-card/90 p-4 shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-sm font-bold text-foreground sm:text-base">
                  <span>{item.q}</span>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="relative z-10 border-t border-border/80 bg-card/70 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
            <img
              src={PLATFORM_BRAND.logoUrl}
              alt={`${PLATFORM_BRAND.name} Logo`}
              className="h-5 w-5 rounded-md object-cover"
            />
            <span>{PLATFORM_BRAND.name}</span>
            <span className="text-muted-foreground">· Built For Strength Clubs & PT Studios</span>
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
