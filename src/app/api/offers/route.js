import { NextResponse } from 'next/server';
import { requireClubFeature } from '@/lib/auth';
import { jsonError } from '@/lib/api-response';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireClubFeature('promoOffers');
    if (auth.error) return auth.error;
    const offers = await store.getClubOffers(auth.user.clubId);
    return NextResponse.json({ offers });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(req) {
  try {
    const auth = await requireClubFeature('promoOffers');
    if (auth.error) return auth.error;
    if (auth.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'FORBIDDEN', message: 'Only gym admins can manage promotional offers.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const offers = await store.updateClubOffers(body?.offers, auth.user.clubId);
    return NextResponse.json({ offers });
  } catch (err) {
    return jsonError(err);
  }
}
