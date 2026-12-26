# Absolute Fitness Club — MERN Mobile Billing App

Mobile-first MERN (MongoDB, Express, React, Node.js — plain JavaScript) billing & gym management app built with **Tailwind CSS**, **shadcn/ui** primitives, **Aceternity UI** effects, **Framer Motion**, and **Lucide React**.

## Features
- **Dashboard (`हिशोब`):** Monthly Profit/Loss spotlight card, Gym vs PT collection split, Expenses, Pending Dues, and Expiring/Expired alerts (auto-hides renewed members).
- **Members & PT:** Search, filter (`All` / `Gym` / `PT` / `Due`), add/edit/renew/2-tap delete, payment history, PT session tracker (`done/total`), and one-tap **WhatsApp Bill**.
- **Trainers:** Manage trainers, monthly PT salaries, and per-trainer PT collection & due totals.
- **Expenses:** Monthly expense tracking & category breakdown bars.
- **Settings & Backup:** Dark/Light theme, default package rates (`1`, `3`, `6`, `12` months), JSON download/copy & restore.

## Local Development
```bash
npm run install:all
npm run dev
```
- Web: `http://localhost:5173`
- API: `http://localhost:5000`
- Set `MONGODB_URI` in `.env` (see `.env.example`) to connect MongoDB; without `MONGODB_URI` locally, Express falls back to `server/data/local-db.json`.

## Vercel Deployment
1. Import `hunt046/absolute-billing` in Vercel (`vercel.json` is preconfigured).
2. Add `MONGODB_URI` in Vercel **Project Settings → Environment Variables**.
3. Deploy — `/api/*` runs via `api/index.js` serverless Express, and static frontend builds from `client/dist`.
