import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentSession();
  if (!user) {
    return NextResponse.json({ error: 'UNAUTHORIZED', message: 'Not authenticated.' }, { status: 401 });
  }
  return NextResponse.json({ user });
}
