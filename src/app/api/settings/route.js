import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PUT(req) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const body = await req.json();
    const rates = await store.updateSettings(body?.rates, auth.user.clubId);
    return NextResponse.json({ rates });
  } catch (err) {
    return jsonError(err);
  }
}
