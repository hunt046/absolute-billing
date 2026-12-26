import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PUT(req) {
  try {
    const body = await req.json();
    const rates = await store.updateSettings(body?.rates);
    return NextResponse.json({ rates });
  } catch (err) {
    return jsonError(err);
  }
}
