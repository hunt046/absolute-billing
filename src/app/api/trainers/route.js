import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    if (!body?.name) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Trainer name is required.' },
        { status: 400 }
      );
    }
    return NextResponse.json(await store.createTrainer(body), { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
