import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;
    return NextResponse.json({ leads: await store.listSaasLeads() });
  } catch (err) {
    return jsonError(err);
  }
}
