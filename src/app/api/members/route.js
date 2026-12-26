import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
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
