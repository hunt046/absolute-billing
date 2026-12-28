import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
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
    const fee = Number(body.fee ?? 0);
    const paidSum = Array.isArray(body.pays) ? body.pays.reduce((s, p) => s + Number(p.a || 0), 0) : 0;
    if (!Number.isFinite(fee) || fee < 0 || paidSum > fee + 0.001) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Fee must be non-negative and initial payment cannot exceed fee.' },
        { status: 400 }
      );
    }
    const result = await store.convertInquiryToMember(params.id, body, auth.user.clubId);
    if (!result) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Inquiry not found.' }, { status: 404 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
