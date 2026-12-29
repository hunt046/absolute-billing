import { DEFAULT_CLUB } from './club-constants';
import { DEMO_STORAGE_KEY, buildDemoSeed } from './demo-seed';
import { uid } from './utils';

const LOCAL_FALLBACK_KEY = 'afc_mern_local_v1';
const LEGACY_KEY = 'afc1';
const DEFAULT_RATES = { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 };

const isClientStoreMode = (mode) => mode === 'browser-local' || mode === 'demo-sandbox';

function readBrowserDb(mode = 'browser-local') {
  const storageKey = mode === 'demo-sandbox' ? DEMO_STORAGE_KEY : LOCAL_FALLBACK_KEY;
  try {
    const raw =
      localStorage.getItem(storageKey) ||
      (mode === 'browser-local' ? localStorage.getItem(LEGACY_KEY) : null);
    if (raw) {
      const parsed = JSON.parse(raw);
      const fallback = mode === 'demo-sandbox' ? buildDemoSeed() : null;
      return {
        club: parsed.club || fallback?.club || { ...DEFAULT_CLUB },
        user: parsed.user || fallback?.user || null,
        mem: Array.isArray(parsed.mem) ? parsed.mem : [],
        inq: Array.isArray(parsed.inq) ? parsed.inq : [],
        tr: Array.isArray(parsed.tr) ? parsed.tr : [],
        ex: Array.isArray(parsed.ex) ? parsed.ex : [],
        rates: parsed.rates || fallback?.rates || { ...DEFAULT_RATES },
        offers: Array.isArray(parsed.offers) ? parsed.offers : fallback?.offers || []
      };
    }
  } catch {
    // ignore storage errors
  }
  if (mode === 'demo-sandbox') {
    const seed = buildDemoSeed();
    writeBrowserDb(seed, 'demo-sandbox');
    return seed;
  }
  return {
    club: { ...DEFAULT_CLUB },
    mem: [],
    inq: [],
    tr: [],
    ex: [],
    rates: { ...DEFAULT_RATES },
    offers: []
  };
}

function writeBrowserDb(data, mode = 'browser-local') {
  const storageKey = mode === 'demo-sandbox' ? DEMO_STORAGE_KEY : LOCAL_FALLBACK_KEY;
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.message || body.error || `Request failed (${res.status})`);
    err.code = body.error;
    err.status = res.status;
    throw err;
  }
  return body;
}

const isFallbackError = (err) =>
  err?.status === 503 || err?.code === 'MONGODB_URI_MISSING' || err?.name === 'TypeError';

export const api = {
  demoBootstrap() {
    const data = readBrowserDb('demo-sandbox');
    return { ...data, mode: 'demo-sandbox' };
  },

  resetDemo() {
    const fresh = buildDemoSeed();
    writeBrowserDb(fresh, 'demo-sandbox');
    return { ...fresh, mode: 'demo-sandbox' };
  },

  async bootstrap() {
    try {
      const data = await request('/api/bootstrap');
      return { ...data, mode: data.mode || 'mongodb' };
    } catch (err) {
      if (isFallbackError(err)) {
        return { ...readBrowserDb('browser-local'), mode: 'browser-local' };
      }
      throw err;
    }
  },

  async createMember(payload, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const doc = { ...payload, id: payload.id || uid(), pays: payload.pays || [] };
      db.mem.push(doc);
      writeBrowserDb(db, mode);
      return doc;
    }
    return request('/api/members', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateMember(id, patch, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.mem = db.mem.map((m) => (m.id === id ? { ...m, ...patch } : m));
      writeBrowserDb(db, mode);
      return db.mem.find((m) => m.id === id);
    }
    return request(`/api/members/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  },

  async addPayment(id, payment, mode) {
    const entry = { ...payment, id: payment.id || uid() };
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.mem = db.mem.map((m) =>
        m.id === id ? { ...m, pays: [...(m.pays || []), entry] } : m
      );
      writeBrowserDb(db, mode);
      return db.mem.find((m) => m.id === id);
    }
    return request(`/api/members/${encodeURIComponent(id)}/payments`, {
      method: 'POST',
      body: JSON.stringify(entry)
    });
  },

  async deleteMember(id, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.mem = db.mem.filter((m) => m.id !== id);
      writeBrowserDb(db, mode);
      return { ok: true };
    }
    return request(`/api/members/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async createInquiry(payload, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const doc = { ...payload, id: payload.id || uid(), status: 'open' };
      db.inq.push(doc);
      writeBrowserDb(db, mode);
      return doc;
    }
    return request('/api/inquiries', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateInquiry(id, patch, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.inq = db.inq.map((q) => (q.id === id ? { ...q, ...patch } : q));
      writeBrowserDb(db, mode);
      return db.inq.find((q) => q.id === id);
    }
    return request(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  },

  async deleteInquiry(id, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.inq = db.inq.filter((q) => q.id !== id);
      writeBrowserDb(db, mode);
      return { ok: true };
    }
    return request(`/api/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async convertInquiry(id, memberPayload, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const member = { ...memberPayload, id: memberPayload.id || uid(), pays: memberPayload.pays || [] };
      db.mem.push(member);
      db.inq = db.inq.map((q) =>
        q.id === id ? { ...q, status: 'converted', convertedMemberId: member.id } : q
      );
      writeBrowserDb(db, mode);
      return { member, inquiry: db.inq.find((q) => q.id === id) };
    }
    return request(`/api/inquiries/${encodeURIComponent(id)}/convert`, {
      method: 'POST',
      body: JSON.stringify(memberPayload)
    });
  },

  async createTrainer(payload, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const doc = { ...payload, id: payload.id || uid() };
      db.tr.push(doc);
      writeBrowserDb(db, mode);
      return doc;
    }
    return request('/api/trainers', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteTrainer(id, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.tr = db.tr.filter((t) => t.id !== id);
      writeBrowserDb(db, mode);
      return { ok: true };
    }
    return request(`/api/trainers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async createExpense(payload, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const doc = { ...payload, id: payload.id || uid() };
      db.ex.push(doc);
      writeBrowserDb(db, mode);
      return doc;
    }
    return request('/api/expenses', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteExpense(id, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.ex = db.ex.filter((e) => e.id !== id);
      writeBrowserDb(db, mode);
      return { ok: true };
    }
    return request(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async updateSettings(rates, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.rates = rates;
      writeBrowserDb(db, mode);
      return { rates };
    }
    return request('/api/settings', { method: 'PUT', body: JSON.stringify({ rates }) });
  },

  async updateClub(patch, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.club = { ...(db.club || DEFAULT_CLUB), ...patch };
      writeBrowserDb(db, mode);
      return { club: db.club };
    }
    return request('/api/club', { method: 'PUT', body: JSON.stringify(patch) });
  },

  async saveOffers(offers, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.offers = offers;
      writeBrowserDb(db, mode);
      return { offers };
    }
    return request('/api/offers', { method: 'PUT', body: JSON.stringify({ offers }) });
  },

  async checkInOffer(memberId, { action = 'checkin', date }, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      db.mem = db.mem.map((m) => {
        if (m.id !== memberId || !m.offer) return m;
        const dates = new Set(m.offer.attendedDates || []);
        if (action === 'undo-checkin') dates.delete(date);
        else dates.add(date);
        return { ...m, offer: { ...m.offer, attendedDates: Array.from(dates).sort() } };
      });
      writeBrowserDb(db, mode);
      return { member: db.mem.find((m) => m.id === memberId) };
    }
    return request(`/api/members/${encodeURIComponent(memberId)}/offer`, {
      method: 'POST',
      body: JSON.stringify({ action, date })
    });
  },

  async settleCashback(memberId, { recordExpense = true, payMode = 'Cash', date }, mode) {
    if (isClientStoreMode(mode)) {
      const db = readBrowserDb(mode);
      const m = db.mem.find((x) => x.id === memberId);
      if (!m?.offer) throw new Error('Offer not found.');
      let expense = null;
      if (recordExpense && Number(m.offer.cashbackAmount) > 0) {
        expense = {
          id: uid(),
          cat: 'Cashback Payout',
          note: `${m.name} · ${m.offer.title}`,
          a: Number(m.offer.cashbackAmount),
          d: date,
          mode: payMode
        };
        db.ex.unshift(expense);
      }
      db.mem = db.mem.map((x) =>
        x.id === memberId
          ? { ...x, offer: { ...x.offer, cashbackPaid: true, cashbackPaidDate: date } }
          : x
      );
      writeBrowserDb(db, mode);
      return { member: db.mem.find((x) => x.id === memberId), expense };
    }
    return request(`/api/members/${encodeURIComponent(memberId)}/offer`, {
      method: 'POST',
      body: JSON.stringify({ action: 'settle-cashback', recordExpense, payMode, date })
    });
  },

  async restoreBackup(payload, mode) {
    if (isClientStoreMode(mode)) {
      const existing = readBrowserDb(mode);
      const next = {
        ...existing,
        mem: payload.mem || [],
        inq: payload.inq || existing.inq || [],
        tr: payload.tr || [],
        ex: payload.ex || [],
        rates: payload.rates || { ...DEFAULT_RATES }
      };
      writeBrowserDb(next, mode);
      return { mode, ...next };
    }
    return request('/api/backup/restore', { method: 'POST', body: JSON.stringify(payload) });
  }
};
