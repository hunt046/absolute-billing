import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE, signToken, verifyToken } from '@/lib/auth-edge';
import { DEFAULT_CLUB_ID } from '@/lib/club-constants';
import { hasClubFeature } from '@/lib/feature-modules';
import { today } from '@/lib/utils';
import { store } from '@/lib/store';

export { AUTH_COOKIE, signToken, verifyToken };

export function hashPassword(plain) {
  return bcrypt.hash(String(plain), 12);
}

export function verifyPassword(plain, hash) {
  return bcrypt.compare(String(plain), String(hash || ''));
}

function timingSafeEqualStr(a, b) {
  const strA = String(a ?? '');
  const strB = String(b ?? '');
  const maxLen = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (strA.charCodeAt(i) || 0) ^ (strB.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export async function verifySuperAdmin(email, password) {
  const envPass = process.env.SUPER_ADMIN_PASSWORD;
  const envEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!envPass || !envEmail) return null;

  if (String(email || '').trim().toLowerCase() !== envEmail) return null;

  const ok = envPass.startsWith('$2')
    ? await verifyPassword(password, envPass)
    : timingSafeEqualStr(password, envPass);

  if (!ok) return null;

  return {
    id: 'super-admin',
    clubId: DEFAULT_CLUB_ID,
    name: 'Platform Super Admin',
    email: envEmail,
    role: 'admin',
    active: true,
    isSuperAdmin: true
  };
}

export async function verifyEnvAdmin(email, password) {
  const envPass = process.env.ADMIN_PASSWORD;
  if (!envPass) return null;

  const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
  if (String(email || '').trim().toLowerCase() !== envEmail) return null;

  const ok = envPass.startsWith('$2')
    ? await verifyPassword(password, envPass)
    : timingSafeEqualStr(password, envPass);

  if (!ok) return null;

  return {
    id: 'env-admin',
    clubId: DEFAULT_CLUB_ID,
    name: 'Club Admin',
    email: envEmail,
    role: 'admin',
    active: true,
    isEnvAdmin: true,
    isSuperAdmin: false
  };
}

export function isClubActive(club) {
  if (!club) return true;
  if (club.status === 'suspended') return false;
  if (club.planExpiry && club.planExpiry < today()) return false;
  return true;
}

export function setAuthCookie(res, token) {
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export function clearAuthCookie(res) {
  res.cookies.set(AUTH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0
  });
}

const userCache = globalThis.__afcUserCache || new Map();
globalThis.__afcUserCache = userCache;

export function invalidateUserCache(id) {
  if (id) userCache.delete(id);
}

export function invalidateClubUserCache(clubId) {
  if (!clubId) {
    userCache.clear();
    return;
  }
  for (const [key, entry] of userCache.entries()) {
    if (!entry?.user || entry.user.clubId === clubId) {
      userCache.delete(key);
    }
  }
}

export async function getCurrentSession() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  if (payload.sub === 'super-admin' && payload.isSuperAdmin) {
    const envEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase() || payload.email;
    return {
      id: 'super-admin',
      clubId: payload.clubId || DEFAULT_CLUB_ID,
      name: payload.name || 'Platform Super Admin',
      email: envEmail,
      role: 'admin',
      active: true,
      isSuperAdmin: true
    };
  }

  if (payload.sub === 'env-admin') {
    const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
    return {
      id: 'env-admin',
      clubId: DEFAULT_CLUB_ID,
      name: payload.name || 'Club Admin',
      email: payload.email || envEmail,
      role: 'admin',
      active: true,
      isEnvAdmin: true,
      isSuperAdmin: false
    };
  }

  const cached = userCache.get(payload.sub);
  if (cached && cached.exp > Date.now()) {
    return cached.user && cached.user.active !== false ? cached.user : null;
  }

  try {
    const user = await store.findUserById(payload.sub);
    if (!user || user.active === false) {
      userCache.set(payload.sub, { user: null, exp: Date.now() + 30_000 });
      return null;
    }
    const club = await store.getClub(user.clubId || DEFAULT_CLUB_ID);
    if (club && !isClubActive(club)) {
      userCache.set(payload.sub, { user: null, exp: Date.now() + 15_000 });
      return null;
    }
    const scopedUser = { ...user, clubId: user.clubId || DEFAULT_CLUB_ID, isSuperAdmin: false };
    userCache.set(payload.sub, { user: scopedUser, exp: Date.now() + 30_000 });
    return scopedUser;
  } catch {
    return null;
  }
}

export async function requireSession() {
  const user = await getCurrentSession();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: 'UNAUTHORIZED', message: 'Authentication required.' }, { status: 401 })
    };
  }
  return { user, error: null };
}

export async function requireAdmin() {
  const { user, error } = await requireSession();
  if (error) return { user: null, error };
  if (user.role !== 'admin') {
    return {
      user: null,
      error: NextResponse.json({ error: 'FORBIDDEN', message: 'Admin access required.' }, { status: 403 })
    };
  }
  return { user, error: null };
}

export async function requireSuperAdmin() {
  const { user, error } = await requireSession();
  if (error) return { user: null, error };
  if (!user.isSuperAdmin) {
    return {
      user: null,
      error: NextResponse.json({ error: 'FORBIDDEN', message: 'Platform Super Admin access required.' }, { status: 403 })
    };
  }
  return { user, error: null };
}

/**
 * Server-side guard for modular per-gym add-on features.
 * Verifies an active session AND confirms the target club has `featureKey` toggled ON.
 */
export async function requireClubFeature(featureKey, clubIdOverride) {
  const { user, error } = await requireSession();
  if (error) return { user: null, club: null, error };

  const cid = clubIdOverride || user.clubId || DEFAULT_CLUB_ID;
  const club = await store.getClub(cid);
  if (!hasClubFeature(club, featureKey)) {
    return {
      user: null,
      club: null,
      error: NextResponse.json(
        {
          error: 'FEATURE_DISABLED',
          feature: featureKey,
          message: 'This add-on module is not enabled for your gym.'
        },
        { status: 403 }
      )
    };
  }
  return { user, club, error: null };
}
