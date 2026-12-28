import { NextResponse } from 'next/server';
import { invalidateClubUserCache, requireSuperAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { today, toIsoDate } from '@/lib/utils';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

function addOneMonth(baseIso) {
  const start = baseIso && baseIso >= today() ? baseIso : today();
  const d = new Date(`${start}T12:00:00`);
  d.setMonth(d.getMonth() + 1);
  return toIsoDate(d);
}

function addOneYear(baseIso) {
  const start = baseIso && baseIso >= today() ? baseIso : today();
  const d = new Date(`${start}T12:00:00`);
  d.setFullYear(d.getFullYear() + 1);
  return toIsoDate(d);
}

export async function PUT(req, { params }) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;

    const body = await req.json();
    const existing = await store.getClub(params.id);
    if (!existing) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Club not found.' }, { status: 404 });
    }

    const patch = { ...body };
    if (body?.action === 'extend-month') {
      patch.planExpiry = addOneMonth(existing.planExpiry);
      patch.status = 'active';
    } else if (body?.action === 'extend-year') {
      patch.planExpiry = addOneYear(existing.planExpiry);
      patch.status = 'active';
    } else if (body?.action === 'suspend') {
      patch.status = 'suspended';
    } else if (body?.action === 'activate') {
      patch.status = 'active';
    } else if (body?.action === 'set-features') {
      patch.features = body?.features && typeof body.features === 'object' ? body.features : {};
    }

    const updated = await store.updateClub(params.id, patch, { allowSubscriptionFields: true });
    invalidateClubUserCache(updated.id);
    return NextResponse.json({ club: updated });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;

    const ok = await store.deleteClubCascade(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Club not found.' }, { status: 404 });
    }
    invalidateClubUserCache(params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
