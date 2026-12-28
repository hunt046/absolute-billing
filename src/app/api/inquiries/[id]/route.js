import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const body = await req.json();
    const updated = await store.updateInquiry(params.id, body, auth.user.clubId);
    if (!updated) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Inquiry not found.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const ok = await store.deleteInquiry(params.id, auth.user.clubId);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Inquiry not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
