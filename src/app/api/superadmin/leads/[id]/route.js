import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;
    const body = await req.json();
    const updated = await store.updateSaasLead(params.id, { status: body?.status });
    if (!updated) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Lead not found.' }, { status: 404 });
    }
    return NextResponse.json({ lead: updated });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;
    const ok = await store.deleteSaasLead(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Lead not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
