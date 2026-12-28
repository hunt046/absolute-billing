'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun
} from 'lucide-react';
import { BackgroundBeams } from '@/components/aceternity/background-beams';
import { SpotlightCard } from '@/components/aceternity/spotlight-card';
import { MovingBorderButton } from '@/components/aceternity/moving-border';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PLATFORM_BRAND } from '@/lib/club-constants';
import { useTheme } from '@/lib/use-theme';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || 'Login failed. Please check your credentials.');
        setShakeKey((k) => k + 1);
        return;
      }
      router.replace(data?.user?.isSuperAdmin ? '/superadmin' : '/');
      router.refresh();
    } catch {
      setError('Unable to reach server. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col justify-center overflow-hidden bg-background px-4 py-8 text-foreground">
      <BackgroundBeams />

      {/* Top Navigation & Theme Toggle */}
      <div className="safe-top fixed inset-x-4 top-4 z-30 flex items-center justify-between">
        <Link
          href="/"
          prefetch={false}
          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-border bg-card/85 px-3 text-xs font-semibold text-muted-foreground shadow-sm backdrop-blur-xl transition-colors hover:text-primary active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-card/85 text-muted-foreground shadow-sm backdrop-blur-xl transition-colors hover:text-primary active:scale-95"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-blue-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto w-full max-w-md space-y-6 pt-8"
      >
        {/* Platform Crest Header (Pure Platform Brand — Routes User Automatically to Their Club) */}
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.65, 0.35] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -inset-3 rounded-full bg-blue-500/30 blur-xl"
            />
            <motion.div
              initial={{ scale: 0.85, rotate: -6 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="relative h-20 w-20 overflow-hidden rounded-3xl bg-slate-950 ring-4 ring-primary/35 shadow-[0_12px_36px_-6px_rgba(37,99,235,0.55)] sm:h-24 sm:w-24"
            >
              <img
                src={PLATFORM_BRAND.logoUrl}
                alt={`${PLATFORM_BRAND.name} Logo`}
                className="h-full w-full object-cover"
              />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.35 }}
            className="mt-4 space-y-1.5"
          >
            <Badge variant="brand" className="px-3 py-0.5 text-[10px] uppercase tracking-widest">
              <Sparkles className="h-3 w-3" />
              Universal Club Sign-In
            </Badge>
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-wider sm:text-4xl">
              {PLATFORM_BRAND.name}
            </h1>
            <p className="text-xs font-medium text-muted-foreground">
              Sign in to access your gym dashboard, bills & PT ledger
            </p>
          </motion.div>
        </div>

        {/* Login Vault Card */}
        <motion.div
          key={shakeKey}
          animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, 0] } : {}}
          transition={{ duration: 0.35 }}
        >
          <SpotlightCard className="border-blue-500/25 p-5 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-xl border border-red-500/35 bg-red-500/12 px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  {error}
                </motion.div>
              )}

              <div>
                <Label htmlFor="login-email">Email Address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@yourgym.in"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <MovingBorderButton
                  type="submit"
                  containerClassName="w-full"
                  className="h-12 w-full text-sm tracking-wide"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Verifying Access...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      SIGN IN TO PORTAL
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </MovingBorderButton>
              </div>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-border/70 pt-3.5 text-[11px] font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span>Multi-Gym Isolated · Bcrypt & JWT Protected</span>
            </div>
          </SpotlightCard>
        </motion.div>

        <p className="text-center text-[11px] text-muted-foreground">
          New gym owner?{' '}
          <Link href="/#contact" className="font-semibold text-primary hover:underline">
            Get started at ₹{PLATFORM_BRAND.annualPrice.toLocaleString('en-IN')}/year →
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
