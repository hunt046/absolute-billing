import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const auth = await requireSession();
    if (auth.error) return auth.error;
    const body = await req.json();
    if (!body?.name || !String(body.name).trim()) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Visitor name is required.' },
        { status: 400 }
      );
    }
    const created = await store.createInquiry(body, auth.user.clubId);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
