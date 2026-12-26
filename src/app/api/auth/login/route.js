import { NextResponse } from 'next/server';
import {
  setAuthCookie,
  signToken,
  verifyEnvAdmin,
  verifyPassword
} from '@/lib/auth';
import { store, sanitizeUser } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Email आणि Password आवश्यक आहे.' },
        { status: 400 }
      );
    }

    // 1. Check .env Super Admin credentials
    const envAdmin = await verifyEnvAdmin(email, password);
    if (envAdmin) {
      const token = await signToken({
        sub: envAdmin.id,
        email: envAdmin.email,
        name: envAdmin.name,
        role: 'admin'
      });
      const res = NextResponse.json({ user: envAdmin });
      setAuthCookie(res, token);
      return res;
    }

    // 2. Check database users (hashed with bcrypt)
    const dbUser = await store.findUserByEmail(email);
    if (!dbUser || !(await verifyPassword(password, dbUser.passwordHash))) {
      return NextResponse.json(
        { error: 'INVALID_CREDENTIALS', message: 'Email किंवा Password चुकीचा आहे.' },
        { status: 401 }
      );
    }

    if (dbUser.active === false) {
      return NextResponse.json(
        { error: 'ACCOUNT_DISABLED', message: 'तुमचे खाते Admin ने तात्पुरते बंद केले आहे.' },
        { status: 403 }
      );
    }

    await store.updateUser(dbUser.id, { lastLoginAt: new Date() });

    const safeUser = sanitizeUser(dbUser);
    const token = await signToken({
      sub: safeUser.id,
      email: safeUser.email,
      name: safeUser.name,
      role: safeUser.role
    });

    const res = NextResponse.json({ user: safeUser });
    setAuthCookie(res, token);
    return res;
  } catch (err) {
    return jsonError(err);
  }
}
