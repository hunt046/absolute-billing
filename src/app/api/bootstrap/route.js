import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const data = await store.getBootstrap(auth.user.clubId);
    return NextResponse.json({ ...data, user: auth.user });
  } catch (err) {
    return jsonError(err);
  }
}
