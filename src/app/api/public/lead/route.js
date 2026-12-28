import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const gymName = String(body?.gymName || '').trim();
    const mob = String(body?.mob || '').trim();

    if (!name || !gymName || mob.replace(/\D/g, '').length < 10) {
      return NextResponse.json(
        { error: 'VALIDATION_ERROR', message: 'Your name, gym name, and a valid 10-digit mobile number are required.' },
        { status: 400 }
      );
    }

    const lead = await store.createSaasLead({
      name: name.slice(0, 80),
      gymName: gymName.slice(0, 100),
      mob: mob.slice(0, 20),
      city: String(body?.city || '').trim().slice(0, 60),
      notes: String(body?.notes || '').trim().slice(0, 300)
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
