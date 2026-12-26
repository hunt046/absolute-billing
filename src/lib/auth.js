import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE, signToken, verifyToken } from '@/lib/auth-edge';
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
    name: 'Club Admin',
    email: envEmail,
    role: 'admin',
    active: true,
    isEnvAdmin: true
  };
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

export async function getCurrentSession() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  if (payload.sub === 'env-admin') {
    const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
    return {
      id: 'env-admin',
      name: payload.name || 'Club Admin',
      email: payload.email || envEmail,
      role: 'admin',
      active: true,
      isEnvAdmin: true
    };
  }

  const cached = userCache.get(payload.sub);
  if (cached && cached.exp > Date.now()) {
    return cached.user && cached.user.active !== false ? cached.user : null;
  }

  try {
    const user = await store.findUserById(payload.sub);
    userCache.set(payload.sub, { user, exp: Date.now() + 30_000 });
    if (!user || user.active === false) return null;
    return user;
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
