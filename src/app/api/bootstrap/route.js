import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await store.getBootstrap());
  } catch (err) {
    return jsonError(err);
  }
}
