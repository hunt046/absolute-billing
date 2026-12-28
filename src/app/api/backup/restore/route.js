import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
    const body = await req.json();
    if (!Array.isArray(body?.mem) || !Array.isArray(body?.tr) || !Array.isArray(body?.ex)) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Invalid backup payload. Expected mem, tr, and ex arrays.' },
        { status: 400 }
      );
    }
    return NextResponse.json(await store.restoreBackup(body, auth.user.clubId));
  } catch (err) {
    return jsonError(err);
  }
}
