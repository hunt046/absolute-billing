import { NextResponse } from 'next/server';
import { hashPassword, invalidateClubUserCache, requireSuperAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;

    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Valid Owner Email and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const superEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    if (superEmail && email === superEmail) {
      return NextResponse.json(
        { error: 'RESERVED_EMAIL', message: 'Cannot use the Platform Super Admin email for a club owner.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await store.upsertClubOwner(params.id, {
      name: body?.name,
      email,
      mob: body?.mob,
      passwordHash
    });

    if (!user) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Club not found.' }, { status: 404 });
    }

    invalidateClubUserCache(params.id);
    return NextResponse.json({ user });
  } catch (err) {
    if (err?.code === 11000 || err?.code === 'DUPLICATE_EMAIL') {
      return NextResponse.json(
        { error: 'DUPLICATE_EMAIL', message: 'This email is already used by another gym.' },
        { status: 409 }
      );
    }
    return jsonError(err);
  }
}
