import { NextResponse } from 'next/server';
import { requireClubFeature } from '@/lib/auth';
import { jsonError } from '@/lib/api-response';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  try {
    const auth = await requireClubFeature('promoOffers');
    if (auth.error) return auth.error;

    const body = await req.json();
    const action = String(body?.action || '').trim();

    if (action === 'checkin' || action === 'undo-checkin') {
      const member = await store.toggleMemberOfferCheckIn(
        params.id,
        { action, date: body?.date },
        auth.user.clubId
      );
      if (!member) {
        return NextResponse.json({ error: 'NOT_FOUND', message: 'Member not found.' }, { status: 404 });
      }
      return NextResponse.json({ member });
    }

    if (action === 'settle-cashback') {
      if (auth.user.role !== 'admin') {
        return NextResponse.json(
          { error: 'FORBIDDEN', message: 'Only gym admins can settle cashback payouts.' },
          { status: 403 }
        );
      }
      const res = await store.settleMemberCashback(
        params.id,
        {
          recordExpense: body?.recordExpense !== false,
          payMode: body?.payMode,
          date: body?.date
        },
        auth.user.clubId
      );
      if (!res) {
        return NextResponse.json({ error: 'NOT_FOUND', message: 'Member not found.' }, { status: 404 });
      }
      return NextResponse.json(res);
    }

    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid offer action.' },
      { status: 400 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
