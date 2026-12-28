import fs from 'node:fs/promises';
import path from 'node:path';
import Member from '@/lib/models/Member';
import Inquiry from '@/lib/models/Inquiry';
import Trainer from '@/lib/models/Trainer';
import Expense from '@/lib/models/Expense';
import Setting from '@/lib/models/Setting';
import User from '@/lib/models/User';
import Club from '@/lib/models/Club';
import SaasLead from '@/lib/models/SaasLead';
import { connectDb } from '@/lib/db';
import {
  DEFAULT_CLUB,
  DEFAULT_CLUB_ID,
  normalizeClub,
  normalizeReceiptPrefix
} from '@/lib/club-constants';
import { hasClubFeature, normalizeClubFeatures } from '@/lib/feature-modules';
import {
  OFFER_KINDS,
  normalizeMemberOffer,
  normalizeOfferList
} from '@/lib/promo-offers';
import { today } from '@/lib/utils';

const LOCAL_DB_PATH = path.join(process.cwd(), 'data', 'local-db.json');

const DEFAULT_RATES = { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 };
const emptyDb = () => ({
  clubs: [],
  mem: [],
  inq: [],
  tr: [],
  ex: [],
  users: [],
  rates: { ...DEFAULT_RATES },
  ratesByClub: {},
  offersByClub: {}
});

export const sanitizeUser = (doc) => {
  if (!doc) return null;
  const { _id, __v, passwordHash, ...rest } = doc;
  return {
    ...rest,
    clubId: rest.clubId || DEFAULT_CLUB_ID
  };
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const normalizeClubId = (clubId) => String(clubId || DEFAULT_CLUB_ID).trim().toLowerCase() || DEFAULT_CLUB_ID;

const scopeFilter = (clubId = DEFAULT_CLUB_ID) => {
  const cid = normalizeClubId(clubId);
  if (cid === DEFAULT_CLUB_ID) {
    return {
      $or: [
        { clubId: DEFAULT_CLUB_ID },
        { clubId: { $exists: false } },
        { clubId: '' },
        { clubId: null }
      ]
    };
  }
  return { clubId: cid };
};

const scopedIdFilter = (id, clubId = DEFAULT_CLUB_ID) => {
  const cid = normalizeClubId(clubId);
  if (cid === DEFAULT_CLUB_ID) {
    return { id, ...scopeFilter(cid) };
  }
  return { id, clubId: cid };
};

const belongsToClub = (doc, clubId = DEFAULT_CLUB_ID) => {
  const cid = normalizeClubId(clubId);
  if (cid === DEFAULT_CLUB_ID) {
    return !doc?.clubId || doc.clubId === DEFAULT_CLUB_ID;
  }
  return doc?.clubId === cid;
};

const clean = (doc) => {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  return rest;
};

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
      clubs: Array.isArray(parsed.clubs) ? parsed.clubs : [],
      mem: Array.isArray(parsed.mem) ? parsed.mem : [],
      inq: Array.isArray(parsed.inq) ? parsed.inq : [],
      tr: Array.isArray(parsed.tr) ? parsed.tr : [],
      ex: Array.isArray(parsed.ex) ? parsed.ex : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      rates: parsed.rates || { ...DEFAULT_RATES },
      ratesByClub: parsed.ratesByClub || {},
      offersByClub: parsed.offersByClub || {}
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
  async getClub(slugOrId = DEFAULT_CLUB_ID) {
    const key = normalizeClubId(slugOrId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const doc = await Club.findOne({ $or: [{ id: key }, { slug: key }] }).lean();
      if (doc) return normalizeClub(clean(doc));
      return key === DEFAULT_CLUB_ID ? normalizeClub(DEFAULT_CLUB) : null;
    }
    const db = await readLocalDb();
    const found = db.clubs.find((c) => c.id === key || c.slug === key);
    if (found) return normalizeClub(found);
    return key === DEFAULT_CLUB_ID ? normalizeClub(DEFAULT_CLUB) : null;
  },

  async listClubs() {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const rows = await Club.find().sort({ createdAt: -1 }).lean();
      const normalized = rows.map((d) => normalizeClub(clean(d)));
      if (!normalized.some((c) => c.id === DEFAULT_CLUB_ID)) {
        normalized.push(normalizeClub(DEFAULT_CLUB));
      }
      return normalized;
    }
    const db = await readLocalDb();
    const list = db.clubs.map(normalizeClub);
    if (!list.some((c) => c.id === DEFAULT_CLUB_ID)) {
      list.push(normalizeClub(DEFAULT_CLUB));
    }
    return list;
  },

  async listClubsWithStats() {
    const clubs = await this.listClubs();
    const mode = await resolveBackend();
    const envFallbackEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();

    if (mode === 'mongodb') {
      const groupByClub = (Model, extraMatch = {}) =>
        Model.aggregate([
          ...(Object.keys(extraMatch).length ? [{ $match: extraMatch }] : []),
          {
            $group: {
              _id: {
                $cond: [
                  { $or: [{ $eq: ['$clubId', null] }, { $eq: ['$clubId', ''] }, { $not: ['$clubId'] }] },
                  DEFAULT_CLUB_ID,
                  '$clubId'
                ]
              },
              count: { $sum: 1 }
            }
          }
        ]);

      const [memAgg, inqAgg, usrAgg, admins] = await Promise.all([
        groupByClub(Member),
        groupByClub(Inquiry, { status: 'open' }),
        groupByClub(User),
        User.find({ role: 'admin' }).sort({ createdAt: 1 }).select('id clubId name email').lean()
      ]);

      const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
      const memMap = toMap(memAgg);
      const inqMap = toMap(inqAgg);
      const usrMap = toMap(usrAgg);

      const ownerByClub = {};
      for (const a of admins) {
        const cid = a.clubId || DEFAULT_CLUB_ID;
        if (!ownerByClub[cid] || a.email === envFallbackEmail) {
          ownerByClub[cid] = { email: a.email, name: a.name, id: a.id };
        }
      }

      return clubs.map((c) => {
        const owner = ownerByClub[c.id] || null;
        const usesEnvFallback = c.id === DEFAULT_CLUB_ID && !owner && Boolean(process.env.ADMIN_PASSWORD);
        return {
          ...c,
          membersCount: memMap[c.id] || 0,
          openInquiriesCount: inqMap[c.id] || 0,
          usersCount: (usrMap[c.id] || 0) + (usesEnvFallback ? 1 : 0),
          ownerEmail: owner?.email || (c.id === DEFAULT_CLUB_ID ? envFallbackEmail : ''),
          ownerName: owner?.name || (c.id === DEFAULT_CLUB_ID ? 'Club Admin' : ''),
          ownerInDb: Boolean(owner)
        };
      });
    }

    const db = await readLocalDb();
    return clubs.map((c) => {
      const clubAdmins = db.users.filter((u) => belongsToClub(u, c.id) && u.role === 'admin');
      const owner =
        clubAdmins.find((a) => a.email === envFallbackEmail) || clubAdmins[clubAdmins.length - 1] || null;
      const usesEnvFallback = c.id === DEFAULT_CLUB_ID && !owner && Boolean(process.env.ADMIN_PASSWORD);
      return {
        ...c,
        membersCount: db.mem.filter((m) => belongsToClub(m, c.id)).length,
        openInquiriesCount: db.inq.filter((q) => belongsToClub(q, c.id) && (q.status || 'open') === 'open').length,
        usersCount: db.users.filter((u) => belongsToClub(u, c.id)).length + (usesEnvFallback ? 1 : 0),
        ownerEmail: owner?.email || (c.id === DEFAULT_CLUB_ID ? envFallbackEmail : ''),
        ownerName: owner?.name || (c.id === DEFAULT_CLUB_ID ? 'Club Admin' : ''),
        ownerInDb: Boolean(owner)
      };
    });
  },

  async upsertClubOwner(clubId, { name, email, mob = '', passwordHash }) {
    const cid = normalizeClubId(clubId);
    const club = await this.getClub(cid);
    if (!club) return null;

    const cleanEmail = String(email || '').trim().toLowerCase();
    const existing = await this.findUserByEmail(cleanEmail);
    if (existing) {
      if (!belongsToClub(existing, cid)) {
        const err = new Error('This email already belongs to another gym.');
        err.status = 409;
        err.code = 'DUPLICATE_EMAIL';
        throw err;
      }
      const patch = {
        role: 'admin',
        active: true,
        passwordHash
      };
      if (name !== undefined && String(name).trim()) patch.name = String(name).trim();
      if (mob !== undefined) patch.mob = String(mob).trim();
      return this.updateUser(existing.id, patch, cid);
    }

    return this.createUser(
      {
        name: String(name || `${club.name} Admin`).trim(),
        email: cleanEmail,
        mob: String(mob || club.phone || '').trim(),
        passwordHash,
        role: 'admin',
        active: true
      },
      cid
    );
  },

  async deleteClubCascade(clubId) {
    const cid = normalizeClubId(clubId);
    if (cid === DEFAULT_CLUB_ID) {
      const err = new Error('Primary default gym cannot be deleted.');
      err.status = 400;
      throw err;
    }
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const existing = await Club.findOne({ id: cid }).lean();
      if (!existing) return false;
      const filter = { clubId: cid };
      await Promise.all([
        Member.deleteMany(filter),
        Inquiry.deleteMany(filter),
        Trainer.deleteMany(filter),
        Expense.deleteMany(filter),
        User.deleteMany(filter),
        Setting.deleteMany({ key: cid }),
        Club.deleteOne({ id: cid })
      ]);
      return true;
    }
    const db = await readLocalDb();
    const before = db.clubs.length;
    db.clubs = db.clubs.filter((c) => c.id !== cid);
    if (db.clubs.length === before) return false;
    db.mem = db.mem.filter((m) => m.clubId !== cid);
    db.inq = db.inq.filter((q) => q.clubId !== cid);
    db.tr = db.tr.filter((t) => t.clubId !== cid);
    db.ex = db.ex.filter((e) => e.clubId !== cid);
    db.users = db.users.filter((u) => u.clubId !== cid);
    if (db.ratesByClub) delete db.ratesByClub[cid];
    await writeLocalDb(db);
    return true;
  },

  async updateClub(clubId, patch, { allowSubscriptionFields = false } = {}) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const existing = (await this.getClub(cid)) || (cid === DEFAULT_CLUB_ID ? normalizeClub(DEFAULT_CLUB) : null);
    if (!existing) return null;

    const update = {};
    if (patch?.name !== undefined) {
      const n = String(patch.name).trim();
      if (!n) {
        const err = new Error('Club name cannot be empty.');
        err.status = 400;
        throw err;
      }
      update.name = n;
    }
    if (patch?.subtitle !== undefined) {
      update.subtitle = String(patch.subtitle).trim() || DEFAULT_CLUB.subtitle;
    }
    if (patch?.phone !== undefined) update.phone = String(patch.phone).trim();
    if (patch?.address !== undefined) update.address = String(patch.address).trim();
    if (patch?.receiptPrefix !== undefined) {
      update.receiptPrefix = normalizeReceiptPrefix(patch.receiptPrefix, update.name || existing.name);
    }
    if (patch?.logoUrl !== undefined) {
      const logo = String(patch.logoUrl || '').trim();
      if (logo.length > 160_000) {
        const err = new Error('Logo image is too large. Please upload a smaller logo.');
        err.status = 400;
        throw err;
      }
      update.logoUrl = logo || DEFAULT_CLUB.logoUrl;
    }
    if (allowSubscriptionFields) {
      if (patch?.status !== undefined) {
        update.status = patch.status === 'suspended' ? 'suspended' : 'active';
      }
      if (patch?.planExpiry !== undefined) {
        update.planExpiry = String(patch.planExpiry || '').trim();
      }
      if (patch?.notes !== undefined) {
        update.notes = String(patch.notes || '').trim();
      }
      if (patch?.features && typeof patch.features === 'object' && !Array.isArray(patch.features)) {
        update.features = normalizeClubFeatures({
          ...(existing.features || {}),
          ...patch.features
        });
      }
    }

    if (mode === 'mongodb') {
      const updated = await Club.findOneAndUpdate(
        { id: cid },
        {
          $set: update,
          $setOnInsert: {
            id: cid,
            slug: cid,
            ...(update.name ? {} : { name: existing.name }),
            ...(update.logoUrl ? {} : { logoUrl: existing.logoUrl }),
            ...(update.receiptPrefix ? {} : { receiptPrefix: existing.receiptPrefix })
          }
        },
        { new: true, upsert: true }
      );
      return normalizeClub(updated.toJSON());
    }

    const db = await readLocalDb();
    const idx = db.clubs.findIndex((c) => c.id === cid);
    const merged = normalizeClub({ ...existing, ...update, id: cid, slug: cid });
    if (idx === -1) db.clubs.push(merged);
    else db.clubs[idx] = merged;
    await writeLocalDb(db);
    return merged;
  },

  async createClubWithAdmin({
    name,
    slug,
    subtitle = DEFAULT_CLUB.subtitle,
    logoUrl = DEFAULT_CLUB.logoUrl,
    receiptPrefix,
    phone = '',
    address = '',
    planExpiry = '',
    notes = '',
    features = {},
    adminName,
    adminEmail,
    adminMob = '',
    passwordHash
  }) {
    const cleanSlug = String(slug || name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);

    if (!cleanSlug || cleanSlug === DEFAULT_CLUB_ID) {
      const err = new Error('Please choose a valid unique club slug.');
      err.status = 400;
      throw err;
    }

    const mode = await resolveBackend();
    const clubDoc = {
      id: cleanSlug,
      slug: cleanSlug,
      name: String(name || '').trim(),
      subtitle: String(subtitle || DEFAULT_CLUB.subtitle).trim(),
      logoUrl: String(logoUrl || DEFAULT_CLUB.logoUrl).trim(),
      receiptPrefix: normalizeReceiptPrefix(receiptPrefix, name),
      phone: String(phone || '').trim(),
      address: String(address || '').trim(),
      status: 'active',
      planExpiry: String(planExpiry || '').trim(),
      notes: String(notes || '').trim(),
      features: normalizeClubFeatures(features)
    };

    if (mode === 'mongodb') {
      const existingClub = await Club.findOne({ $or: [{ id: cleanSlug }, { slug: cleanSlug }] }).lean();
      if (existingClub) {
        const err = new Error('A club with this URL slug already exists.');
        err.status = 409;
        err.code = 'DUPLICATE_CLUB';
        throw err;
      }
      const createdClub = await Club.create(clubDoc);
      try {
        const adminUser = await this.createUser(
          {
            name: adminName || `${clubDoc.name} Admin`,
            email: adminEmail,
            mob: adminMob,
            passwordHash,
            role: 'admin',
            active: true
          },
          cleanSlug
        );
        return { club: normalizeClub(createdClub.toJSON()), admin: adminUser };
      } catch (err) {
        await Club.deleteOne({ id: cleanSlug });
        throw err;
      }
    }

    const db = await readLocalDb();
    if (db.clubs.some((c) => c.id === cleanSlug || c.slug === cleanSlug)) {
      const err = new Error('A club with this URL slug already exists.');
      err.status = 409;
      err.code = 'DUPLICATE_CLUB';
      throw err;
    }
    db.clubs.push(clubDoc);
    await writeLocalDb(db);
    try {
      const adminUser = await this.createUser(
        {
          name: adminName || `${clubDoc.name} Admin`,
          email: adminEmail,
          mob: adminMob,
          passwordHash,
          role: 'admin',
          active: true
        },
        cleanSlug
      );
      return { club: normalizeClub(clubDoc), admin: adminUser };
    } catch (err) {
      const nextDb = await readLocalDb();
      nextDb.clubs = nextDb.clubs.filter((c) => c.id !== cleanSlug);
      await writeLocalDb(nextDb);
      throw err;
    }
  },

  async getBootstrap(clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const club = (await this.getClub(cid)) || normalizeClub(DEFAULT_CLUB);

    if (mode === 'mongodb') {
      const filter = scopeFilter(cid);
      const settingFilter =
        cid === DEFAULT_CLUB_ID
          ? { key: { $in: ['default', DEFAULT_CLUB_ID] } }
          : { key: cid };
      const [mem, inq, tr, ex, setting] = await Promise.all([
        Member.find(filter).sort({ createdAt: 1 }).lean(),
        Inquiry.find(filter).sort({ createdAt: 1 }).lean(),
        Trainer.find(filter).sort({ createdAt: 1 }).lean(),
        Expense.find(filter).sort({ d: -1, createdAt: -1 }).lean(),
        Setting.findOne(settingFilter).lean()
      ]);
      const offers = hasClubFeature(club, 'promoOffers')
        ? normalizeOfferList(setting?.offers)
        : [];
      return {
        mode,
        club,
        mem: mem.map(clean),
        inq: inq.map(clean),
        tr: tr.map(clean),
        ex: ex.map(clean),
        rates: setting?.rates || { ...DEFAULT_RATES },
        offers
      };
    }
    const db = await readLocalDb();
    const rates =
      cid === DEFAULT_CLUB_ID
        ? db.rates || { ...DEFAULT_RATES }
        : db.ratesByClub?.[cid] || { ...DEFAULT_RATES };
    const offers = hasClubFeature(club, 'promoOffers')
      ? normalizeOfferList(db.offersByClub?.[cid])
      : [];
    return {
      mode,
      club,
      mem: db.mem.filter((m) => belongsToClub(m, cid)),
      inq: db.inq.filter((q) => belongsToClub(q, cid)),
      tr: db.tr.filter((t) => belongsToClub(t, cid)),
      ex: db.ex.filter((e) => belongsToClub(e, cid)),
      rates,
      offers
    };
  },

  async createMember(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      clubId: cid,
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
      pays: normalizePays(payload.pays),
      ...(payload.offer !== undefined ? { offer: normalizeMemberOffer(payload.offer) } : {})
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

  async updateMember(id, patch, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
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
      'pays',
      'offer'
    ];
    const update = {};
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        update[k] =
          k === 'pays'
            ? normalizePays(patch[k])
            : k === 'offer'
              ? normalizeMemberOffer(patch[k])
              : patch[k];
      }
    }
    if (mode === 'mongodb') {
      const updated = await Member.findOneAndUpdate(
        scopedIdFilter(id, cid),
        { $set: update },
        { new: true }
      );
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const idx = db.mem.findIndex((m) => m.id === id && belongsToClub(m, cid));
    if (idx === -1) return null;
    db.mem[idx] = { ...db.mem[idx], ...update };
    await writeLocalDb(db);
    return db.mem[idx];
  },

  async addPayment(id, payment, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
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
      const filter = scopedIdFilter(id, cid);
      const existing = await Member.findOne(filter).lean();
      if (!existing) return null;
      assertNotOverpaid(existing);
      const updated = await Member.findOneAndUpdate(filter, { $push: { pays: entry } }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const member = db.mem.find((m) => m.id === id && belongsToClub(m, cid));
    if (!member) return null;
    assertNotOverpaid(member);
    member.pays = Array.isArray(member.pays) ? member.pays : [];
    member.pays.push(entry);
    await writeLocalDb(db);
    return member;
  },

  async createInquiry(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      clubId: cid,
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

  async updateInquiry(id, patch, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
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
      const updated = await Inquiry.findOneAndUpdate(
        scopedIdFilter(id, cid),
        { $set: update },
        { new: true }
      );
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    db.inq = Array.isArray(db.inq) ? db.inq : [];
    const idx = db.inq.findIndex((q) => q.id === id && belongsToClub(q, cid));
    if (idx === -1) return null;
    db.inq[idx] = { ...db.inq[idx], ...update };
    await writeLocalDb(db);
    return db.inq[idx];
  },

  async deleteInquiry(id, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Inquiry.deleteOne(scopedIdFilter(id, cid));
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    db.inq = Array.isArray(db.inq) ? db.inq : [];
    const before = db.inq.length;
    db.inq = db.inq.filter((q) => !(q.id === id && belongsToClub(q, cid)));
    await writeLocalDb(db);
    return db.inq.length < before;
  },

  async convertInquiryToMember(inquiryId, memberPayload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const existing =
      mode === 'mongodb'
        ? await Inquiry.findOne(scopedIdFilter(inquiryId, cid)).lean()
        : ((await readLocalDb()).inq || []).find((q) => q.id === inquiryId && belongsToClub(q, cid));
    if (!existing) return null;
    if (existing.status === 'converted') {
      const err = new Error('This inquiry has already been converted to a member.');
      err.status = 409;
      err.code = 'ALREADY_CONVERTED';
      throw err;
    }

    const member = await this.createMember(memberPayload, cid);
    const convertedAt = new Date().toISOString();
    const inquiry = await this.updateInquiry(
      inquiryId,
      {
        status: 'converted',
        convertedMemberId: member.id,
        convertedAt
      },
      cid
    );
    return { member, inquiry };
  },

  async deleteMember(id, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Member.deleteOne(scopedIdFilter(id, cid));
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.mem.length;
    db.mem = db.mem.filter((m) => !(m.id === id && belongsToClub(m, cid)));
    await writeLocalDb(db);
    return db.mem.length < before;
  },

  async createTrainer(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      clubId: cid,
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

  async deleteTrainer(id, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Trainer.deleteOne(scopedIdFilter(id, cid));
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.tr.length;
    db.tr = db.tr.filter((t) => !(t.id === id && belongsToClub(t, cid)));
    await writeLocalDb(db);
    return db.tr.length < before;
  },

  async createExpense(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      clubId: cid,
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

  async deleteExpense(id, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await Expense.deleteOne(scopedIdFilter(id, cid));
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.ex.length;
    db.ex = db.ex.filter((e) => !(e.id === id && belongsToClub(e, cid)));
    await writeLocalDb(db);
    return db.ex.length < before;
  },

  async updateSettings(rates, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const cleanRates = {
      0: Number(rates?.[0]) || 0,
      1: Number(rates?.[1]) || 0,
      3: Number(rates?.[3]) || 0,
      6: Number(rates?.[6]) || 0,
      12: Number(rates?.[12]) || 0
    };
    if (mode === 'mongodb') {
      const key = cid === DEFAULT_CLUB_ID ? 'default' : cid;
      const updated = await Setting.findOneAndUpdate(
        { key },
        { $set: { key, clubId: cid, rates: cleanRates } },
        { new: true, upsert: true }
      );
      return updated.toJSON().rates;
    }
    const db = await readLocalDb();
    if (cid === DEFAULT_CLUB_ID) {
      db.rates = cleanRates;
    } else {
      db.ratesByClub = db.ratesByClub || {};
      db.ratesByClub[cid] = cleanRates;
    }
    await writeLocalDb(db);
    return cleanRates;
  },

  async getClubOffers(clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const settingFilter =
        cid === DEFAULT_CLUB_ID
          ? { key: { $in: ['default', DEFAULT_CLUB_ID] } }
          : { key: cid };
      const setting = await Setting.findOne(settingFilter).lean();
      return normalizeOfferList(setting?.offers);
    }
    const db = await readLocalDb();
    return normalizeOfferList(db.offersByClub?.[cid]);
  },

  async updateClubOffers(offers, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const cleanOffers = normalizeOfferList(offers);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const key = cid === DEFAULT_CLUB_ID ? 'default' : cid;
      const updated = await Setting.findOneAndUpdate(
        { key },
        { $set: { key, clubId: cid, offers: cleanOffers } },
        { new: true, upsert: true }
      );
      return normalizeOfferList(updated.toJSON().offers);
    }
    const db = await readLocalDb();
    db.offersByClub = db.offersByClub || {};
    db.offersByClub[cid] = cleanOffers;
    await writeLocalDb(db);
    return cleanOffers;
  },

  async toggleMemberOfferCheckIn(id, { action = 'checkin', date = today() }, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))
      ? String(date)
      : today();
    const mode = await resolveBackend();

    const applyCheckIn = (memberDoc) => {
      const offer = normalizeMemberOffer(memberDoc?.offer);
      if (!offer || offer.kind !== OFFER_KINDS.ATTENDANCE_CASHBACK) {
        const err = new Error('This member is not enrolled in an attendance cashback offer.');
        err.status = 400;
        throw err;
      }
      const nextDates = new Set(offer.attendedDates || []);
      if (action === 'undo-checkin') {
        nextDates.delete(targetDate);
      } else {
        nextDates.add(targetDate);
      }
      return {
        ...offer,
        attendedDates: Array.from(nextDates).sort()
      };
    };

    if (mode === 'mongodb') {
      const filter = scopedIdFilter(id, cid);
      const existing = await Member.findOne(filter).lean();
      if (!existing) return null;
      const nextOffer = applyCheckIn(existing);
      const updated = await Member.findOneAndUpdate(
        filter,
        { $set: { offer: nextOffer } },
        { new: true }
      );
      return updated ? updated.toJSON() : null;
    }

    const db = await readLocalDb();
    const idx = db.mem.findIndex((m) => m.id === id && belongsToClub(m, cid));
    if (idx === -1) return null;
    const nextOffer = applyCheckIn(db.mem[idx]);
    db.mem[idx] = { ...db.mem[idx], offer: nextOffer };
    await writeLocalDb(db);
    return db.mem[idx];
  },

  async settleMemberCashback(
    id,
    { recordExpense = true, payMode = 'Cash', date = today() } = {},
    clubId = DEFAULT_CLUB_ID
  ) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    let existing = null;
    if (mode === 'mongodb') {
      existing = clean(await Member.findOne(scopedIdFilter(id, cid)).lean());
    } else {
      const db = await readLocalDb();
      existing = db.mem.find((m) => m.id === id && belongsToClub(m, cid)) || null;
    }
    if (!existing) return null;

    const offer = normalizeMemberOffer(existing.offer);
    if (!offer || offer.kind !== OFFER_KINDS.ATTENDANCE_CASHBACK) {
      const err = new Error('Member is not enrolled in a cashback challenge.');
      err.status = 400;
      throw err;
    }
    if (offer.cashbackPaid) {
      const err = new Error('Cashback has already been settled for this member.');
      err.status = 409;
      throw err;
    }
    if ((offer.attendedDates || []).length < Number(offer.targetDays || 1)) {
      const err = new Error(
        `Attendance target not met (${offer.attendedDates.length}/${offer.targetDays} days).`
      );
      err.status = 400;
      throw err;
    }

    let expense = null;
    if (recordExpense && Number(offer.cashbackAmount) > 0) {
      expense = await this.createExpense(
        {
          cat: 'Cashback Payout',
          note: `${existing.name} · ${offer.title} (${offer.targetDays}d)`,
          a: Number(offer.cashbackAmount),
          d: date || today(),
          mode: payMode || 'Cash'
        },
        cid
      );
    }

    const updatedOffer = {
      ...offer,
      cashbackPaid: true,
      cashbackPaidDate: date || today(),
      cashbackExpenseId: expense?.id || ''
    };
    const member = await this.updateMember(id, { offer: updatedOffer }, cid);
    return { member, expense };
  },

  async restoreBackup(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    const mem = Array.isArray(payload.mem) ? payload.mem : [];
    const inq = Array.isArray(payload.inq) ? payload.inq : null;
    const tr = Array.isArray(payload.tr) ? payload.tr : [];
    const ex = Array.isArray(payload.ex) ? payload.ex : [];
    const rates = payload.rates || { ...DEFAULT_RATES };

    if (mode === 'mongodb') {
      const filter = scopeFilter(cid);
      const tasks = [
        Member.deleteMany(filter),
        Trainer.deleteMany(filter),
        Expense.deleteMany(filter)
      ];
      if (inq) tasks.push(Inquiry.deleteMany(filter));
      await Promise.all(tasks);
      if (mem.length) {
        await Member.insertMany(
          mem.map((m) => ({ ...m, id: m.id || uid(), clubId: cid, pays: normalizePays(m.pays) }))
        );
      }
      if (inq?.length) {
        await Inquiry.insertMany(inq.map((q) => ({ ...q, id: q.id || uid(), clubId: cid })));
      }
      if (tr.length) await Trainer.insertMany(tr.map((t) => ({ ...t, id: t.id || uid(), clubId: cid })));
      if (ex.length) await Expense.insertMany(ex.map((e) => ({ ...e, id: e.id || uid(), clubId: cid })));
      await this.updateSettings(rates, cid);
      return this.getBootstrap(cid);
    }

    const existingLocal = await readLocalDb();
    const next = {
      ...existingLocal,
      mem: [
        ...existingLocal.mem.filter((m) => !belongsToClub(m, cid)),
        ...mem.map((m) => ({ ...m, id: m.id || uid(), clubId: cid }))
      ],
      inq: inq
        ? [
            ...existingLocal.inq.filter((q) => !belongsToClub(q, cid)),
            ...inq.map((q) => ({ ...q, id: q.id || uid(), clubId: cid }))
          ]
        : existingLocal.inq || [],
      tr: [
        ...existingLocal.tr.filter((t) => !belongsToClub(t, cid)),
        ...tr.map((t) => ({ ...t, id: t.id || uid(), clubId: cid }))
      ],
      ex: [
        ...existingLocal.ex.filter((e) => !belongsToClub(e, cid)),
        ...ex.map((e) => ({ ...e, id: e.id || uid(), clubId: cid }))
      ]
    };
    if (cid === DEFAULT_CLUB_ID) {
      next.rates = rates;
    } else {
      next.ratesByClub = { ...(existingLocal.ratesByClub || {}), [cid]: rates };
    }
    await writeLocalDb(next);
    return this.getBootstrap(cid);
  },

  async listUsers(clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const rows = await User.find(scopeFilter(cid)).sort({ createdAt: -1 }).lean();
      return rows.map(sanitizeUser);
    }
    const db = await readLocalDb();
    return db.users.filter((u) => belongsToClub(u, cid)).map(sanitizeUser);
  },

  async findUserByEmail(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const doc = await User.findOne({ email: cleanEmail }).lean();
      if (!doc) return null;
      const { _id, __v, ...rest } = doc;
      return { ...rest, clubId: rest.clubId || DEFAULT_CLUB_ID };
    }
    const db = await readLocalDb();
    const u = db.users.find((row) => row.email === cleanEmail) || null;
    return u ? { ...u, clubId: u.clubId || DEFAULT_CLUB_ID } : null;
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

  async createUser(payload, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(payload?.clubId || clubId);
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      clubId: cid,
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

  async updateUser(id, patch, clubId = null) {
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
      const filter = clubId ? scopedIdFilter(id, clubId) : { id };
      const updated = await User.findOneAndUpdate(filter, { $set: update }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    const idx = db.users.findIndex((u) => u.id === id && (!clubId || belongsToClub(u, clubId)));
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

  async deleteUser(id, clubId = DEFAULT_CLUB_ID) {
    const cid = normalizeClubId(clubId);
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await User.deleteOne(scopedIdFilter(id, cid));
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    const before = db.users.length;
    db.users = db.users.filter((u) => !(u.id === id && belongsToClub(u, cid)));
    await writeLocalDb(db);
    return db.users.length < before;
  },

  async createSaasLead(payload) {
    const mode = await resolveBackend();
    const doc = {
      id: payload.id || uid(),
      name: String(payload.name || '').trim(),
      gymName: String(payload.gymName || '').trim(),
      mob: String(payload.mob || '').trim(),
      city: String(payload.city || '').trim(),
      notes: String(payload.notes || '').trim(),
      status: 'new'
    };
    if (mode === 'mongodb') {
      const created = await SaasLead.create(doc);
      return created.toJSON();
    }
    const db = await readLocalDb();
    db.leads = Array.isArray(db.leads) ? db.leads : [];
    const stamped = { ...doc, createdAt: new Date().toISOString() };
    db.leads.unshift(stamped);
    await writeLocalDb(db);
    return stamped;
  },

  async listSaasLeads() {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const rows = await SaasLead.find().sort({ createdAt: -1 }).lean();
      return rows.map(clean);
    }
    const db = await readLocalDb();
    return Array.isArray(db.leads) ? db.leads : [];
  },

  async updateSaasLead(id, patch) {
    const mode = await resolveBackend();
    const update = {};
    if (['new', 'onboarded', 'archived'].includes(patch?.status)) {
      update.status = patch.status;
    }
    if (mode === 'mongodb') {
      const updated = await SaasLead.findOneAndUpdate({ id }, { $set: update }, { new: true });
      return updated ? updated.toJSON() : null;
    }
    const db = await readLocalDb();
    db.leads = Array.isArray(db.leads) ? db.leads : [];
    const idx = db.leads.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    db.leads[idx] = { ...db.leads[idx], ...update };
    await writeLocalDb(db);
    return db.leads[idx];
  },

  async deleteSaasLead(id) {
    const mode = await resolveBackend();
    if (mode === 'mongodb') {
      const res = await SaasLead.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const db = await readLocalDb();
    db.leads = Array.isArray(db.leads) ? db.leads : [];
    const before = db.leads.length;
    db.leads = db.leads.filter((l) => l.id !== id);
    await writeLocalDb(db);
    return db.leads.length < before;
  }
};
