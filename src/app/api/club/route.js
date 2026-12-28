import { NextResponse } from 'next/server';
import { requireAdmin, requireSession } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const club = await store.getClub(auth.user.clubId);
    return NextResponse.json({ club });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
    const body = await req.json();
    const club = await store.updateClub(auth.user.clubId, {
      name: body?.name,
      subtitle: body?.subtitle,
      logoUrl: body?.logoUrl,
      receiptPrefix: body?.receiptPrefix,
      phone: body?.phone,
      address: body?.address
    });
    if (!club) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Club not found.' }, { status: 404 });
    }
    return NextResponse.json({ club });
  } catch (err) {
    return jsonError(err);
  }
}
