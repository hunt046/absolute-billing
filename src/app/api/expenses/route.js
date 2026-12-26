import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const amount = Number(body?.a);
    if (!body?.cat || !body?.d || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Category, date, and positive amount are required.' },
        { status: 400 }
      );
    }
    return NextResponse.json(await store.createExpense(body), { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
