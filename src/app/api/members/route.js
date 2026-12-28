import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';
import { hasClubFeature } from '@/lib/feature-modules';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const body = await req.json();
    if (!body?.name || !body?.start || !body?.end) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Member name, start, and end dates are required.' },
        { status: 400 }
      );
    }
    const fee = Number(body.fee ?? 0);
    const paidSum = Array.isArray(body.pays) ? body.pays.reduce((s, p) => s + Number(p.a || 0), 0) : 0;
    if (!Number.isFinite(fee) || fee < 0 || paidSum > fee + 0.001) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Fee must be non-negative and initial payment cannot exceed fee.' },
        { status: 400 }
      );
    }
    const payload = { ...body };
    if (payload.offer !== undefined) {
      const club = await store.getClub(auth.user.clubId);
      if (!hasClubFeature(club, 'promoOffers')) {
        delete payload.offer;
      }
    }
    const created = await store.createMember(payload, auth.user.clubId);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
