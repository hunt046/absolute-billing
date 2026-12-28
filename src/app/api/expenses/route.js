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
    const amount = Number(body?.a);
    if (!body?.cat || !body?.d || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Category, date, and positive amount are required.' },
        { status: 400 }
      );
    }
    return NextResponse.json(await store.createExpense(body, auth.user.clubId), { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
