# Absolute Fitness Club — Next.js Mobile Billing App

Mobile-first **Next.js (App Router, plain JavaScript) + MongoDB (Mongoose)** billing & gym management app built with **Tailwind CSS**, **shadcn/ui** primitives, **Aceternity UI** effects, **Framer Motion**, and **Lucide React**.

## Features
- **Dashboard (`हिशोब`):** Monthly Profit/Loss spotlight card, Gym vs PT collection split, Expenses, Pending Dues, and Expiring/Expired alerts (auto-hides renewed members).
- **Members & PT:** Search, filter (`All` / `Gym` / `PT` / `Due`), add/edit/renew/2-tap delete, payment history, PT session tracker (`done/total`), and one-tap **WhatsApp Bill**.
- **Trainers:** Manage trainers, monthly PT salaries, and per-trainer PT collection & due totals.
- **Expenses:** Monthly expense tracking & category breakdown bars.
- **Settings & Backup:** Dark/Light theme, default package rates (`1`, `3`, `6`, `12` months), JSON download/copy & restore.

## Local Development
```bash
npm install
npm run dev
```
- App & API: `http://localhost:3000`
- Set `MONGODB_URI` in `.env.local` (see `.env.example`) to connect MongoDB; without `MONGODB_URI` locally, API route handlers fall back to `data/local-db.json`.

## Vercel Deployment
1. Import `hunt046/absolute-billing` in Vercel (Next.js is detected automatically).
2. Add `MONGODB_URI` in Vercel **Project Settings → Environment Variables**.
3. Deploy — `/api/*` runs as Next.js Route Handlers with Mongoose connection caching.
