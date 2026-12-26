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
    if (!body?.name || !body?.start || !body?.end) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Member name, start, and end dates are required.' },
        { status: 400 }
      );
    }
    const created = await store.createMember(body);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
