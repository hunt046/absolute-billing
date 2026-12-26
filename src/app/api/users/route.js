import { NextResponse } from 'next/server';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
    return NextResponse.json({ users: await store.listUsers() });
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
        { error: 'VALIDATION_ERROR', message: 'नाव, वैध Email आणि किमान 6 अक्षरांचा Password आवश्यक आहे.' },
        { status: 400 }
      );
    }

    const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
    if (email === envEmail) {
      return NextResponse.json(
        { error: 'RESERVED_EMAIL', message: 'हा Super Admin Email राखीव आहे.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await store.createUser({
      name,
      email,
      mob: body?.mob || '',
      passwordHash,
      role,
      active: body?.active !== false
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err?.code === 11000 || err?.code === 'DUPLICATE_EMAIL') {
      return NextResponse.json(
        { error: 'DUPLICATE_EMAIL', message: 'हा Email आधीच वापरलेला आहे.' },
        { status: 409 }
      );
    }
    return jsonError(err);
  }
}
