import fs from 'node:fs/promises';
import path from 'node:path';
import Member from '@/lib/models/Member';
import Inquiry from '@/lib/models/Inquiry';
import Trainer from '@/lib/models/Trainer';
import Expense from '@/lib/models/Expense';
import Setting from '@/lib/models/Setting';
import User from '@/lib/models/User';
import { connectDb } from '@/lib/db';

const LOCAL_DB_PATH = path.join(process.cwd(), 'data', 'local-db.json');

const DEFAULT_RATES = { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 };
const emptyDb = () => ({ mem: [], inq: [], tr: [], ex: [], users: [], rates: { ...DEFAULT_RATES } });

export const sanitizeUser = (doc) => {
  if (!doc) return null;
  const { _id, __v, passwordHash, ...rest } = doc;
  return rest;
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const normalizePays = (pays) =>
  Array.isArray(pays)
    ? pays.map((p) => ({
        id: p.id || uid(),
        d: String(p.d),
        a: Number(p.a) || 0,
        mode: String(p.mode || 'Cash')
      }))
    : [];

async function readLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      mem: Array.isArray(parsed.mem) ? parsed.mem : [],
      inq: Array.isArray(parsed.inq) ? parsed.inq : [],
      tr: Array.isArray(parsed.tr) ? parsed.tr : [],
      ex: Array.isArray(parsed.ex) ? parsed.ex : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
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
      const [mem, inq, tr, ex, setting] = await Promise.all([
        Member.find().sort({ createdAt: 1 }).lean(),
        Inquiry.find().sort({ createdAt: 1 }).lean(),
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
        inq: inq.map(clean),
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
      dob: String(payload.dob || '').trim(),
      emergencyContact: String(payload.emergencyContact || '').trim(),
      address: String(payload.address || '').trim(),
      type: payload.type === 'PT' ? 'PT' : 'Gym',
      months: payload.months === 0 || payload.months === '0' ? 0 : Number(payload.months) || 1,
      tr: String(payload.tr || ''),
      start: String(payload.start),
      end: String(payload.end),
      fee: Number(payload.fee) || 0,
      sessionsTotal: Number(payload.sessionsTotal) || 0,
      sessionsDone: Number(payload.sessionsDone) || 0,
      pays: normalizePays(payload.pays)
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
    const allowed = [
      'name',
      'mob',
      'dob',
      'emergencyContact',
      'address',
      'type',
      'months',
      'tr',
      'start',
      'end',
      'fee',
      'sessionsTotal',
      'sessionsDone',
      'pays'
    ];
    const update = {};
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        update[k] = k === 'pays' ? normalizePays(patch[k]) : patch[k];
      }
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
    const assertNotOverpaid = (memberDoc) => {
      const paid = (memberDoc.pays || []).reduce((s, p) => s + Number(p.a || 0), 0);
      const due = Math.max(0, Number(memberDoc.fee || 0) - paid);
      if (entry.a > due + 0.001) {
        const err = new Error('Payment amount exceeds remaining due.');
        err.status = 400;
        err.code = 'OVERPAYMENT';
        throw err;
      }
    };
    if (mode === 'mongodb') {
      const existing = await Member.findOne({ id }).lean();
      if (!existing) return null;
      assertNotOverpaid(existing);
      const updated = await Member.findOneAndUpdate({ id }, { $push: { pays: entry } }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const member = db.mem.find((m) => m.id === id);
    if (!member) return null;
    assertNotOverpaid(member);
    member.pays = Array.isArray(member.pays) ? member.pays : [];
    member.pays.push(entry);
    await writeLocalDb(db);
    return member;
  },

  async createInquiry(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      name: String(payload.name || '').trim(),
      mob: String(payload.mob || '').trim(),
      dob: String(payload.dob || '').trim(),
      emergencyContact: String(payload.emergencyContact || '').trim(),
      address: String(payload.address || '').trim(),
      interestedType: payload.interestedType === 'PT' ? 'PT' : 'Gym',
      months: payload.months === 0 || payload.months === '0' ? 0 : Number(payload.months) || 1,
      tr: String(payload.tr || ''),
      expectedStartDate: String(payload.expectedStartDate || '').trim(),
      quotedFee: Number(payload.quotedFee) || 0,
      notes: String(payload.notes || '').trim(),
      status: ['open', 'converted', 'closed'].includes(payload.status) ? payload.status : 'open',
      convertedMemberId: String(payload.convertedMemberId || ''),
      convertedAt: String(payload.convertedAt || '')
    };
    if (mode === 'mongodb') {
      const created = await Inquiry.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    db.inq = Array.isArray(db.inq) ? db.inq : [];
    db.inq.push(doc);
    await writeLocalDb(db);
    return doc;
  },

  async updateInquiry(id, patch) {
    const mode = await resolveBackend();
    const allowed = [
      'name',
      'mob',
      'dob',
      'emergencyContact',
      'address',
      'interestedType',
      'months',
      'tr',
      'expectedStartDate',
      'quotedFee',
      'notes',
      'status',
      'convertedMemberId',
      'convertedAt'
    ];
    const update = {};
    for (const k of allowed) {
      if (patch[k] !== undefined) update[k] = patch[k];
    }
    if (mode === 'mongodb') {
      const updated = await Inquiry.findOneAndUpdate({ id }, { $set: update }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    db.inq = Array.isArray(db.inq) ? db.inq : [];
    const idx = db.inq.findIndex((q) => q.id === id);
    if (idx === -1) return null;
    db.inq[idx] = { ...db.inq[idx], ...update };
    await writeLocalDb(db);
    return db.inq[idx];
  },

  async deleteInquiry(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Inquiry.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    db.inq = Array.isArray(db.inq) ? db.inq : [];
    const before = db.inq.length;
    db.inq = db.inq.filter((q) => q.id !== id);
    await writeLocalDb(db);
    return db.inq.length < before;
  },

  async convertInquiryToMember(inquiryId, memberPayload) {
    const mode = await resolveBackend();
    const existing =
      mode === 'mongodb'
        ? await Inquiry.findOne({ id: inquiryId }).lean()
        : ((await readLocalDb()).inq || []).find((q) => q.id === inquiryId);
    if (!existing) return null;
    if (existing.status === 'converted') {
      const err = new Error('This inquiry has already been converted to a member.');
      err.status = 409;
      err.code = 'ALREADY_CONVERTED';
      throw err;
    }

    const member = await this.createMember(memberPayload);
    const convertedAt = new Date().toISOString();
    const inquiry = await this.updateInquiry(inquiryId, {
      status: 'converted',
      convertedMemberId: member.id,
      convertedAt
    });
    return { member, inquiry };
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
      0: Number(rates?.[0]) || 0,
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
    const inq = Array.isArray(payload.inq) ? payload.inq : null;
    const tr = Array.isArray(payload.tr) ? payload.tr : [];
    const ex = Array.isArray(payload.ex) ? payload.ex : [];
    const rates = payload.rates || { ...DEFAULT_RATES };

    if (mode === 'mongodb') {
      const tasks = [Member.deleteMany({}), Trainer.deleteMany({}), Expense.deleteMany({})];
      if (inq) tasks.push(Inquiry.deleteMany({}));
      await Promise.all(tasks);
      if (mem.length) {
        await Member.insertMany(
          mem.map((m) => ({ ...m, id: m.id || uid(), pays: normalizePays(m.pays) }))
        );
      }
      if (inq?.length) {
        await Inquiry.insertMany(inq.map((q) => ({ ...q, id: q.id || uid() })));
      }
      if (tr.length) await Trainer.insertMany(tr.map((t) => ({ ...t, id: t.id || uid() })));
      if (ex.length) await Expense.insertMany(ex.map((e) => ({ ...e, id: e.id || uid() })));
      await Setting.findOneAndUpdate({ key: 'default' }, { $set: { rates } }, { upsert: true });
      return this.getBootstrap();
    }

    const existingLocal = await readLocalDb();
    const next = {
      ...existingLocal,
      mem,
      inq: inq || existingLocal.inq || [],
      tr,
      ex,
      rates
    };
    await writeLocalDb(next);
    return { mode, ...next };
  },

  async listUsers() {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const rows = await User.find().sort({ createdAt: -1 }).lean();
      return rows.map(sanitizeUser);
    }
    const db = await readLocalDb();
    return db.users.map(sanitizeUser);
  },

  async findUserByEmail(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const doc = await User.findOne({ email: cleanEmail }).lean();
      if (!doc) return null;
      const { _id, __v, ...rest } = doc;
      return rest;
    }
    const db = await readLocalDb();
    return db.users.find((u) => u.email === cleanEmail) || null;
  },

  async findUserById(id) {
    if (!id) return null;
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const doc = await User.findOne({ id }).lean();
      return sanitizeUser(doc);
    }
    const db = await readLocalDb();
    return sanitizeUser(db.users.find((u) => u.id === id) || null);
  },

  async createUser(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim().toLowerCase(),
      mob: String(payload.mob || '').trim(),
      passwordHash: String(payload.passwordHash),
      role: payload.role === 'admin' ? 'admin' : 'staff',
      active: payload.active !== false,
      lastLoginAt: null
    };
    if (mode === 'mongodb') {
      const created = await User.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    if (db.users.some((u) => u.email === doc.email)) {
      const err = new Error('Email already exists.');
      err.status = 409;
      err.code = 'DUPLICATE_EMAIL';
      throw err;
    }
    const stamped = { ...doc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    db.users.unshift(stamped);
    await writeLocalDb(db);
    return sanitizeUser(stamped);
  },

  async updateUser(id, patch) {
    const mode = await resolveBackend();
    const update = {};
    if (patch.name !== undefined) update.name = String(patch.name).trim();
    if (patch.email !== undefined) update.email = String(patch.email).trim().toLowerCase();
    if (patch.mob !== undefined) update.mob = String(patch.mob).trim();
    if (patch.role !== undefined) update.role = patch.role === 'admin' ? 'admin' : 'staff';
    if (patch.active !== undefined) update.active = Boolean(patch.active);
    if (patch.passwordHash !== undefined) update.passwordHash = String(patch.passwordHash);
    if (patch.lastLoginAt !== undefined) update.lastLoginAt = patch.lastLoginAt;

    if (mode === 'mongodb') {
      const updated = await User.findOneAndUpdate({ id }, { $set: update }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    if (update.email && db.users.some((u, i) => i !== idx && u.email === update.email)) {
      const err = new Error('Email already exists.');
      err.status = 409;
      err.code = 'DUPLICATE_EMAIL';
      throw err;
    }
    db.users[idx] = { ...db.users[idx], ...update, updatedAt: new Date().toISOString() };
    await writeLocalDb(db);
    return sanitizeUser(db.users[idx]);
  },

  async deleteUser(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await User.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.users.length;
    db.users = db.users.filter((u) => u.id !== id);
    await writeLocalDb(db);
    return db.users.length < before;
  }
};
