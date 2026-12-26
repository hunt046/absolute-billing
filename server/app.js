import express from 'express';
import cors from 'cors';
import { connectDb } from './db.js';
import { store } from './store.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get(
  '/api/health',
  wrap(async (_req, res) => {
    try {
      const status = await connectDb();
      res.json({ ok: true, dbConnected: status.ok, mode: status.mode });
    } catch (err) {
      res.status(503).json({ ok: false, dbConnected: false, mode: 'error', error: err.message });
    }
  })
);

app.get(
  '/api/bootstrap',
  wrap(async (_req, res) => {
    res.json(await store.getBootstrap());
  })
);

app.post(
  '/api/members',
  wrap(async (req, res) => {
    if (!req.body?.name || !req.body?.start || !req.body?.end) {
      return res.status(400).json({ error: 'Member name, start, and end dates are required.' });
    }
    const created = await store.createMember(req.body);
    res.status(201).json(created);
  })
);

app.put(
  '/api/members/:id',
  wrap(async (req, res) => {
    const updated = await store.updateMember(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Member not found.' });
    res.json(updated);
  })
);

app.post(
  '/api/members/:id/payments',
  wrap(async (req, res) => {
    const amount = Number(req.body?.a);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid positive payment amount is required.' });
    }
    const updated = await store.addPayment(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Member not found.' });
    res.json(updated);
  })
);

app.delete(
  '/api/members/:id',
  wrap(async (req, res) => {
    const ok = await store.deleteMember(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Member not found.' });
    res.json({ ok: true });
  })
);

app.post(
  '/api/trainers',
  wrap(async (req, res) => {
    if (!req.body?.name) {
      return res.status(400).json({ error: 'Trainer name is required.' });
    }
    res.status(201).json(await store.createTrainer(req.body));
  })
);

app.delete(
  '/api/trainers/:id',
  wrap(async (req, res) => {
    const ok = await store.deleteTrainer(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Trainer not found.' });
    res.json({ ok: true });
  })
);

app.post(
  '/api/expenses',
  wrap(async (req, res) => {
    const amount = Number(req.body?.a);
    if (!req.body?.cat || !req.body?.d || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Category, date, and positive amount are required.' });
    }
    res.status(201).json(await store.createExpense(req.body));
  })
);

app.delete(
  '/api/expenses/:id',
  wrap(async (req, res) => {
    const ok = await store.deleteExpense(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Expense not found.' });
    res.json({ ok: true });
  })
);

app.put(
  '/api/settings',
  wrap(async (req, res) => {
    const rates = await store.updateSettings(req.body?.rates);
    res.json({ rates });
  })
);

app.post(
  '/api/backup/restore',
  wrap(async (req, res) => {
    if (!Array.isArray(req.body?.mem) || !Array.isArray(req.body?.tr) || !Array.isArray(req.body?.ex)) {
      return res.status(400).json({ error: 'Invalid backup payload. Expected mem, tr, and ex arrays.' });
    }
    res.json(await store.restoreBackup(req.body));
  })
);

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.code || 'SERVER_ERROR',
    message: err.message || 'Internal server error'
  });
});

export default app;
