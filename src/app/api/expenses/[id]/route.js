import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function DELETE(_req, { params }) {
  try {
    const ok = await store.deleteExpense(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Expense not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
