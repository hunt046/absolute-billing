import { NextResponse } from 'next/server';
import {
  setAuthCookie,
  signToken,
  verifyEnvAdmin,
  verifyPassword,
  verifySuperAdmin
} from '@/lib/auth';
import { DEFAULT_CLUB_ID } from '@/lib/club-constants';
import { today } from '@/lib/utils';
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
        { error: 'VALIDATION_ERROR', message: 'Email and password are required.' },
        { status: 400 }
      );
    }

    // 1. Check .env Platform Super Admin credentials (if configured)
    const superAdmin = await verifySuperAdmin(email, password);
    if (superAdmin) {
      const token = await signToken({
        sub: superAdmin.id,
        clubId: superAdmin.clubId,
        email: superAdmin.email,
        name: superAdmin.name,
        role: 'admin',
        isSuperAdmin: true
      });
      const res = NextResponse.json({ user: superAdmin });
      setAuthCookie(res, token);
      return res;
    }

    // 2. Check database users first (Super Admin created/managed owners & gym staff take priority over .env fallback)
    const dbUser = await store.findUserByEmail(email);
    if (dbUser) {
      if (!(await verifyPassword(password, dbUser.passwordHash))) {
        return NextResponse.json(
          { error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
          { status: 401 }
        );
      }

      if (dbUser.active === false) {
        return NextResponse.json(
          { error: 'ACCOUNT_DISABLED', message: 'Your account has been disabled by the Admin.' },
          { status: 403 }
        );
      }

      const clubId = dbUser.clubId || DEFAULT_CLUB_ID;
      const club = await store.getClub(clubId);
      if (club?.status === 'suspended') {
        return NextResponse.json(
          {
            error: 'CLUB_SUSPENDED',
            message: 'This club account is suspended. Please contact your software provider.'
          },
          { status: 403 }
        );
      }
      if (club?.planExpiry && club.planExpiry < today()) {
        return NextResponse.json(
          { error: 'PLAN_EXPIRED', message: 'Annual subscription expired. Please renew to continue.' },
          { status: 403 }
        );
      }

      await store.updateUser(dbUser.id, { lastLoginAt: new Date() }, clubId);

      const safeUser = sanitizeUser(dbUser);
      const token = await signToken({
        sub: safeUser.id,
        clubId: safeUser.clubId,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role,
        isSuperAdmin: false
      });

      const res = NextResponse.json({ user: safeUser, club });
      setAuthCookie(res, token);
      return res;
    }

    // 3. Fallback to .env Default Club Admin ONLY if that email isn't in MongoDB users yet
    const envAdmin = await verifyEnvAdmin(email, password);
    if (envAdmin) {
      const club = await store.getClub(DEFAULT_CLUB_ID);
      if (club?.status === 'suspended') {
        return NextResponse.json(
          { error: 'CLUB_SUSPENDED', message: 'This club account is suspended.' },
          { status: 403 }
        );
      }
      const token = await signToken({
        sub: envAdmin.id,
        clubId: envAdmin.clubId,
        email: envAdmin.email,
        name: envAdmin.name,
        role: 'admin',
        isSuperAdmin: false
      });
      const res = NextResponse.json({ user: envAdmin, club });
      setAuthCookie(res, token);
      return res;
    }

    return NextResponse.json(
      { error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      { status: 401 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
