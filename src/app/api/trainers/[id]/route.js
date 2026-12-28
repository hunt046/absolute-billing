import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function DELETE(_req, { params }) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const ok = await store.deleteTrainer(params.id, auth.user.clubId);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Trainer not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
