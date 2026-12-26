import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Member from './models/Member.js';
import Trainer from './models/Trainer.js';
import Expense from './models/Expense.js';
import Setting from './models/Setting.js';
import { connectDb } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.join(__dirname, 'data', 'local-db.json');

const DEFAULT_RATES = { 1: 0, 3: 0, 6: 0, 12: 0 };
const emptyDb = () => ({ mem: [], tr: [], ex: [], rates: { ...DEFAULT_RATES } });

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

async function readLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      mem: Array.isArray(parsed.mem) ? parsed.mem : [],
      tr: Array.isArray(parsed.tr) ? parsed.tr : [],
      ex: Array.isArray(parsed.ex) ? parsed.ex : [],
      rates: parsed.rates || { ...DEFAULT_RATES }
    };
  } catch {
    return emptyDb();
  }
}

async function writeLocalDb(data) {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Resolve active persistence backend (MongoDB or local JSON file in non-serverless dev).
 */
export async function resolveBackend() {
  const status = await connectDb();
  if (status.mode === 'unconfigured') {
    const err = new Error('MONGODB_URI is not configured in environment variables.');
    err.status = 503;
    err.code = 'MONGODB_URI_MISSING';
    throw err;
  }
  return status.mode;
}

export const store = {
  async getBootstrap() {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const [mem, tr, ex, setting] = await Promise.all([
        Member.find().sort({ createdAt: 1 }).lean(),
        Trainer.find().sort({ createdAt: 1 }).lean(),
        Expense.find().sort({ d: -1, createdAt: -1 }).lean(),
        Setting.findOne({ key: 'default' }).lean()
      ]);
      const clean = (doc) => {
        const { _id, __v, ...rest } = doc;
        return rest;
      };
      return {
        mode,
        mem: mem.map(clean),
        tr: tr.map(clean),
        ex: ex.map(clean),
        rates: setting?.rates || { ...DEFAULT_RATES }
      };
    }
    const db = await readLocalDb();
    return { mode, ...db };
  },

  async createMember(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      name: String(payload.name || '').trim(),
      mob: String(payload.mob || '').trim(),
      type: payload.type === 'PT' ? 'PT' : 'Gym',
      months: Number(payload.months) || 1,
      tr: String(payload.tr || ''),
      start: String(payload.start),
      end: String(payload.end),
      fee: Number(payload.fee) || 0,
      sessionsTotal: Number(payload.sessionsTotal) || 0,
      sessionsDone: Number(payload.sessionsDone) || 0,
      pays: Array.isArray(payload.pays) ? payload.pays : []
    };
    if (mode === 'mongodb') {
      const created = await Member.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    db.mem.push(doc);
    await writeLocalDb(db);
    return doc;
  },

  async updateMember(id, patch) {
    const mode = await resolveBackend();
    const allowed = ['name', 'mob', 'type', 'months', 'tr', 'start', 'end', 'fee', 'sessionsTotal', 'sessionsDone', 'pays'];
    const update = {};
    for (const k of allowed) {
      if (patch[k] !== undefined) update[k] = patch[k];
    }
    if (mode === 'mongodb') {
      const updated = await Member.findOneAndUpdate({ id }, { $set: update }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const idx = db.mem.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    db.mem[idx] = { ...db.mem[idx], ...update };
    await writeLocalDb(db);
    return db.mem[idx];
  },

  async addPayment(id, payment) {
    const mode = await resolveBackend();
    const entry = {
      id: payment.id || uid(),
      d: String(payment.d),
      a: Number(payment.a),
      mode: String(payment.mode || 'Cash')
    };
    if (mode === 'mongodb') {
      const updated = await Member.findOneAndUpdate({ id }, { $push: { pays: entry } }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const member = db.mem.find((m) => m.id === id);
    if (!member) return null;
    member.pays = Array.isArray(member.pays) ? member.pays : [];
    member.pays.push(entry);
    await writeLocalDb(db);
    return member;
  },

  async deleteMember(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Member.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.mem.length;
    db.mem = db.mem.filter((m) => m.id !== id);
    await writeLocalDb(db);
    return db.mem.length < before;
  },

  async createTrainer(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      name: String(payload.name || '').trim(),
      mob: String(payload.mob || '').trim(),
      sal: Number(payload.sal) || 0
    };
    if (mode === 'mongodb') {
      const created = await Trainer.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    db.tr.push(doc);
    await writeLocalDb(db);
    return doc;
  },

  async deleteTrainer(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Trainer.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.tr.length;
    db.tr = db.tr.filter((t) => t.id !== id);
    await writeLocalDb(db);
    return db.tr.length < before;
  },

  async createExpense(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      cat: String(payload.cat || 'Miscellaneous').trim(),
      note: String(payload.note || '').trim(),
      a: Number(payload.a) || 0,
      d: String(payload.d),
      mode: String(payload.mode || 'Cash')
    };
    if (mode === 'mongodb') {
      const created = await Expense.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    db.ex.push(doc);
    await writeLocalDb(db);
    return doc;
  },

  async deleteExpense(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Expense.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.ex.length;
    db.ex = db.ex.filter((e) => e.id !== id);
    await writeLocalDb(db);
    return db.ex.length < before;
  },

  async updateSettings(rates) {
    const mode = await resolveBackend();
    const cleanRates = {
      1: Number(rates?.[1]) || 0,
      3: Number(rates?.[3]) || 0,
      6: Number(rates?.[6]) || 0,
      12: Number(rates?.[12]) || 0
    };
    if (mode === 'mongodb') {
      const updated = await Setting.findOneAndUpdate(
        { key: 'default' },
        { $set: { rates: cleanRates } },
        { new: true, upsert: true }
      );
      return updated.toJSON().rates;
    }
    const db = await readLocalDb();
    db.rates = cleanRates;
    await writeLocalDb(db);
    return cleanRates;
  },

  async restoreBackup(payload) {
    const mode = await resolveBackend();
    const mem = Array.isArray(payload.mem) ? payload.mem : [];
    const tr = Array.isArray(payload.tr) ? payload.tr : [];
    const ex = Array.isArray(payload.ex) ? payload.ex : [];
    const rates = payload.rates || { ...DEFAULT_RATES };

    if (mode === 'mongodb') {
      await Promise.all([Member.deleteMany({}), Trainer.deleteMany({}), Expense.deleteMany({})]);
      if (mem.length) await Member.insertMany(mem.map((m) => ({ ...m, id: m.id || uid() })));
      if (tr.length) await Trainer.insertMany(tr.map((t) => ({ ...t, id: t.id || uid() })));
      if (ex.length) await Expense.insertMany(ex.map((e) => ({ ...e, id: e.id || uid() })));
      await Setting.findOneAndUpdate({ key: 'default' }, { $set: { rates } }, { upsert: true });
      return this.getBootstrap();
    }

    const next = { mem, tr, ex, rates };
    await writeLocalDb(next);
    return { mode, ...next };
  }
};
