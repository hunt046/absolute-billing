import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    if (!Array.isArray(body?.mem) || !Array.isArray(body?.tr) || !Array.isArray(body?.ex)) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Invalid backup payload. Expected mem, tr, and ex arrays.' },
        { status: 400 }
      );
    }
    return NextResponse.json(await store.restoreBackup(body));
  } catch (err) {
    return jsonError(err);
  }
}
