import { NextResponse } from 'next/server';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
    return NextResponse.json({ users: await store.listUsers(auth.user.clubId) });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await req.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const role = body?.role === 'admin' ? 'admin' : 'staff';

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Name, valid email, and a password of at least 6 characters are required.' },
        { status: 400 }
      );
    }

    const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
    const superEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    if (email === envEmail || (superEmail && email === superEmail)) {
      return NextResponse.json(
        { error: 'RESERVED_EMAIL', message: 'This Admin email is reserved.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await store.createUser(
      {
        name,
        email,
        mob: body?.mob || '',
        passwordHash,
        role,
        active: body?.active !== false
      },
      auth.user.clubId
    );

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err?.code === 11000 || err?.code === 'DUPLICATE_EMAIL') {
      return NextResponse.json(
        { error: 'DUPLICATE_EMAIL', message: 'This email is already in use.' },
        { status: 409 }
      );
    }
    return jsonError(err);
  }
}
