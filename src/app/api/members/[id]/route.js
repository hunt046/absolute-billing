import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const body = await req.json();
    const updated = await store.updateMember(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Member not found.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const ok = await store.deleteMember(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Member not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
