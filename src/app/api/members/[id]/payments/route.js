import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const body = await req.json();
    const amount = Number(body?.a);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Valid positive payment amount is required.' },
        { status: 400 }
      );
    }
    const updated = await store.addPayment(params.id, body, auth.user.clubId);
    if (!updated) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Member not found.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    return jsonError(err);
  }
}
